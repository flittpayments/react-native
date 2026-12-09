#import <UIKit/UIKit.h>

#import "RNCloudipsp.h"
#import <React/RCTLog.h>
#import <PassKit/PassKit.h>

API_AVAILABLE(ios(11.0))
@interface RNCloudipsp () <PKPaymentAuthorizationViewControllerDelegate>

@property (nonatomic, strong) RCTPromiseResolveBlock applePayResolve;
@property (nonatomic, strong) RCTPromiseRejectBlock applePayRejecter;
@property (nonatomic, strong) RCTPromiseResolveBlock applePayCompleteResolver;
@property (nonatomic, strong) void (^applePayCallback)(PKPaymentAuthorizationResult *);

@end

@implementation RNCloudipsp

RCT_EXPORT_MODULE();

+ (BOOL)requiresMainQueueSetup
{
    return YES;
}

RCT_EXPORT_METHOD(supportsApplePay:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)
{
    BOOL result = [PKPaymentAuthorizationViewController canMakePayments];
    resolve([NSNumber numberWithBool:result]);
}

RCT_EXPORT_METHOD(applePay:(NSDictionary *)config
                    amount:(NSInteger)amount
                  currency:(NSString *)currency
                     about:(NSString *)about
                   resolve:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)rejecter)
{
    self.applePayResolve = resolve;
    self.applePayRejecter = rejecter;

    NSDictionary* data = [config objectForKey:@"data"];
    PKPaymentRequest *paymentRequest = [[PKPaymentRequest alloc] init];
    paymentRequest.countryCode = [RNCloudipsp countryCodeFromData:data];
    paymentRequest.supportedNetworks = [RNCloudipsp supportedNetworksFromData:data];
    paymentRequest.merchantCapabilities = PKMerchantCapability3DS;
    paymentRequest.merchantIdentifier = [data objectForKey:@"merchantIdentifier"];
    paymentRequest.currencyCode = currency;
    
    NSDecimalNumber *fixedAmount = [[NSDecimalNumber alloc] initWithMantissa:amount exponent:-2 isNegative:NO];
    NSMutableArray *items = [NSMutableArray new];
    PKPaymentSummaryItem *infoItem = [PKPaymentSummaryItem summaryItemWithLabel:about amount:fixedAmount];
    [items addObject:infoItem];

    PKPaymentSummaryItem *mainItem = [PKPaymentSummaryItem summaryItemWithLabel: [config objectForKey:@"businessName"] amount:fixedAmount];
    [items addObject:mainItem];
    paymentRequest.paymentSummaryItems = items;
    
    dispatch_async(dispatch_get_main_queue(), ^{
        PKPaymentAuthorizationViewController *controller = [[PKPaymentAuthorizationViewController alloc] initWithPaymentRequest:paymentRequest];
        controller.delegate = self;
        UIViewController *topViewController = [UIApplication sharedApplication].keyWindow.rootViewController;
        [topViewController presentViewController:controller animated:YES completion:nil];
    });
}

- (UIViewController *)topViewController{
    return [self topViewController:[UIApplication sharedApplication].keyWindow.rootViewController];
}

- (UIViewController *)topViewController:(UIViewController *)rootViewController
{
    if (rootViewController.presentedViewController == nil) {
        return rootViewController;
    }
    
    if ([rootViewController.presentedViewController isKindOfClass:[UINavigationController class]]) {
        UINavigationController *navigationController = (UINavigationController *)rootViewController.presentedViewController;
        UIViewController *lastViewController = [[navigationController viewControllers] lastObject];
        return [self topViewController:lastViewController];
    }
    
    UIViewController *presentedViewController = (UIViewController *)rootViewController.presentedViewController;
    return [self topViewController:presentedViewController];
}

RCT_EXPORT_METHOD(applePayComplete:(BOOL)success
                           resolve:(RCTPromiseResolveBlock)resolve
                          rejecter:(RCTPromiseRejectBlock)rejecter)
{
    if (self.applePayCallback) {
        if (@available(iOS 11.0, *)) {
            // The sheet is still waiting for the result: resolve once it is dismissed
            // (see paymentAuthorizationViewControllerDidFinish:).
            self.applePayCompleteResolver = resolve;
            void (^callback)(PKPaymentAuthorizationResult *) = self.applePayCallback;
            self.applePayCallback = nil;
        
            dispatch_async(dispatch_get_main_queue(), ^{
                if (success) {
                    callback([[PKPaymentAuthorizationResult alloc] initWithStatus:PKPaymentAuthorizationStatusSuccess errors:nil]);
                } else {
                    callback([[PKPaymentAuthorizationResult alloc] initWithStatus:PKPaymentAuthorizationStatusFailure errors:nil]);
                }
            });
            return;
        }
    }
    // No sheet is waiting for a result (it was already dismissed, e.g. canceled or timed out):
    // resolve right away instead of leaving the promise pending forever.
    resolve(nil);
}

- (void)paymentAuthorizationViewControllerDidFinish:(PKPaymentAuthorizationViewController *)controller {
    RCTPromiseResolveBlock completeResolver = self.applePayCompleteResolver;
    RCTPromiseRejectBlock payRejecter = self.applePayRejecter;

    self.applePayCompleteResolver = nil;
    self.applePayResolve = nil;
    self.applePayRejecter = nil;
    self.applePayCallback = nil;

    [controller dismissViewControllerAnimated:YES completion:^{
        if (payRejecter) {
            payRejecter(@"UserCanceled", @"User canceled ApplePay authentication", nil);
            return;
        }

        if (completeResolver) {
            completeResolver(nil);
        }
    }];
}

- (void)paymentAuthorizationViewController:(PKPaymentAuthorizationViewController *)controller
                       didAuthorizePayment:(PKPayment *)payment
                                   handler:(void (^)(PKPaymentAuthorizationResult *result))completion
API_AVAILABLE(ios(11.0))
{
    self.applePayCallback = completion;
    NSError *jsonError;
    
    NSDictionary *paymentData = [NSJSONSerialization JSONObjectWithData:payment.token.paymentData options:NSJSONReadingMutableContainers error:&jsonError];
    NSDictionary *paymentMethod = @{
                                    @"displayName":payment.token.paymentMethod.displayName,
                                    @"network":payment.token.paymentMethod.network,
                                    @"type": [RNCloudipsp paymentMethodName: payment.token.paymentMethod.type],
                                    };
    NSDictionary *paymentToken = @{
                                   @"paymentData": paymentData,
                                   @"paymentMethod": paymentMethod,
                                   @"transactionIdentifier": payment.token.transactionIdentifier
                                   };
    NSMutableDictionary *data = [NSMutableDictionary new];
    [data setObject:paymentToken forKey:@"token"];
    if (payment.shippingContact != nil) {
        NSDictionary *shipingContact = @{
                                         @"emailAddress": payment.shippingContact.emailAddress,
                                         @"familyName": payment.shippingContact.name.familyName,
                                         @"givenName": payment.shippingContact.name.givenName,
                                         @"phoneNumber": payment.shippingContact.phoneNumber.stringValue,
                                         };
        [data setObject:shipingContact forKey:@"shippingContact"];
    }
    self.applePayResolve(data);
    self.applePayResolve = nil;
    self.applePayRejecter = nil;
}

// Maps the backend's Apple Pay `supportedNetworks` (e.g. ["visa", "mastercard", "amex"])
// to PassKit networks. Falls back to Visa, Mastercard and Amex when nothing usable is provided.
+ (NSArray<NSString *> *)supportedNetworksFromData:(NSDictionary *)data
{
    NSMutableArray<NSString *> *networks = [NSMutableArray new];
    id configured = [data isKindOfClass:[NSDictionary class]] ? [data objectForKey:@"supportedNetworks"] : nil;
    if ([configured isKindOfClass:[NSArray class]]) {
        for (id item in (NSArray *)configured) {
            if (![item isKindOfClass:[NSString class]]) {
                continue;
            }
            NSString *lower = [(NSString *)item lowercaseString];
            NSString *name = [lower stringByReplacingOccurrencesOfString:@"[^a-z]"
                                                              withString:@""
                                                                 options:NSRegularExpressionSearch
                                                                   range:NSMakeRange(0, lower.length)];
            NSString *network = nil;
            if ([name isEqualToString:@"visa"]) {
                network = PKPaymentNetworkVisa;
            } else if ([name isEqualToString:@"mastercard"]) {
                network = PKPaymentNetworkMasterCard;
            } else if ([name isEqualToString:@"amex"] || [name isEqualToString:@"americanexpress"]) {
                network = PKPaymentNetworkAmex;
            } else if ([name isEqualToString:@"discover"]) {
                network = PKPaymentNetworkDiscover;
            } else if ([name isEqualToString:@"jcb"]) {
                if (@available(iOS 10.1, *)) {
                    network = PKPaymentNetworkJCB;
                }
            } else if ([name isEqualToString:@"maestro"]) {
                if (@available(iOS 12.0, *)) {
                    network = PKPaymentNetworkMaestro;
                }
            }
            if (network != nil && ![networks containsObject:network]) {
                [networks addObject:network];
            }
        }
    }
    if (networks.count == 0) {
        return @[PKPaymentNetworkVisa, PKPaymentNetworkMasterCard, PKPaymentNetworkAmex];
    }
    return networks;
}

+ (NSString *)countryCodeFromData:(NSDictionary *)data
{
    id countryCode = [data isKindOfClass:[NSDictionary class]] ? [data objectForKey:@"countryCode"] : nil;
    if ([countryCode isKindOfClass:[NSString class]] && [(NSString *)countryCode length] == 2) {
        return [(NSString *)countryCode uppercaseString];
    }
    return @"US";
}

+ (NSString *)paymentMethodName:(PKPaymentMethodType)type API_AVAILABLE(ios(9.0)){
    switch (type) {
        case PKPaymentMethodTypeDebit:
            return @"debit";
        case PKPaymentMethodTypeCredit:
            return @"credit";
        case PKPaymentMethodTypePrepaid:
            return @"prepaid";
        case PKPaymentMethodTypeStore:
            return @"store";
        default:
            return @"unknown";
    }
}

@end
