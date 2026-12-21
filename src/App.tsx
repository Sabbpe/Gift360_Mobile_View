import { Switch, Route, Router as WouterRouter, useLocation, Redirect } from "wouter";
import { lazy, Suspense, useState, useEffect } from "react";
import PayUsingSheet from "@/components/PayUsingSheet";
import { CardPaymentReturn, RecoveredCardPanel } from "@/components/CardPaymentStatus";
import type { CardPaymentSnapshot, RecoveredCard } from "@/lib/cardPaymentReturn";
import { Toaster } from "./components/ui/toaster";
import CheckoutGateDialog from "./components/CheckoutGateDialog";
import CookieConsentBanner from "./components/CookieConsentBanner";
import ConsentNoticeStep from "./components/ConsentNoticeStep";
import { TooltipProvider } from "./components/ui/tooltip";
import { ThemeProvider } from "./contexts/SimpleTheme";
import { GuideProvider } from "./contexts/GuideContext";
import { useBrowserLocation } from "wouter/use-browser-location";
import { AuthProvider, useAuthContext } from "./contexts/AuthContext";
import { ConfigProvider } from "./contexts/ConfigContext";
import SupportChatWidget from "./components/SupportChatWidget";
import FeedbackOrchestrator from "./components/FeedbackOrchestrator";
import TamperedOrderGuard from "./components/TamperedOrderGuard";
// import Onboarding from "./pages/Onboarding"; // Onboarding/splash screens disabled
import { NotificationProvider } from "./contexts/NotificationContext";
import { trackPageView } from "./lib/analytics";
import { savePostLoginRedirect } from "./lib/postLoginRedirect";
import { useCatalogueMarket } from "./lib/catalogueMarket";

const Login = lazy(() => import("@/pages/Login"));
const Register = lazy(() => import("@/pages/Register"));
const Home = lazy(() => import("./pages/Home"));
const DistributorLandingPage = lazy(() => import("./pages/DistributorLandingPage"));
const ResellerLandingPage = lazy(() => import("./pages/ResellerLandingPage"));
const ResellerDashboard = lazy(() => import("./pages/ResellerDashboard"));
const ResellerCatalog = lazy(() => import("./pages/ResellerCatalog"));
const ResellerCart = lazy(() => import("./pages/ResellerCart"));
const CorporateLandingPage = lazy(() => import("./pages/CorporateLandingPage"));
const Brands = lazy(() => import("./pages/Brands"));
const Categories = lazy(() => import("./pages/Categories"));
const Offers = lazy(() => import("./pages/Offers"));
const VoucherDetails = lazy(() => import("./pages/VoucherDetails"));
const Cart = lazy(() => import("./pages/Cart"));
const NotFound = lazy(() => import("./pages/not-found"));
const BrandDetailsPage = lazy(() => import("./pages/BrandDetailsPage"));
const PaymentResult = lazy(() => import("./pages/PaymentResult"));
const Orders = lazy(() => import("./pages/Orders"));
const MyOrders = lazy(() => import("./pages/MyOrders"));
const OrderCheckout = lazy(() => import("./pages/OrderCheckout"));
const OrderDetails = lazy(() => import("./pages/OrderDetails"));
const Privacy = lazy(() => import("./pages/Privacy"));
const SettingsPrivacy = lazy(() => import("./pages/SettingsPrivacy"));
const Terms = lazy(() => import("./pages/Terms"));
const Consent = lazy(() => import("./pages/Consent"));
const Refund = lazy(() => import("./pages/Refund"));
const DeleteAccount = lazy(() => import("./pages/DeleteAccount"));
const Profile = lazy(() => import("./pages/Profile"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Nearby = lazy(() => import("./pages/Nearby"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const BlogPage = lazy(() => import("./pages/BlogPage"));
const SingleBlogPage = lazy(() => import("./pages/SingleBlogPage"));
const FAQPage = lazy(() => import("./pages/FAQPage"));
const FAQTopicPage = lazy(() => import("./pages/FAQTopicPage"));
const LoginIssues = lazy(() => import("./pages/LoginIssues"));
const BulkPurchase = lazy(() => import("./pages/BulkPurchase"));
const SuperCoinVoucherPreview = lazy(() => import("./pages/SuperCoinVoucherPreview"));
const RewardsPage = lazy(() => import("./pages/RewardsPage"));
const ResellerResetPassword = lazy(() => import("./pages/ResellerResetPassword"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));

const ONBOARDING_KEY = "g360_onboarding_v3";

// One-time or sensitive pages we never send a user back to after login.
const NO_RETURN_PREFIXES = [
  "/payment-result", "/reset-password", "/forgot-password",
  "/onboarding", "/admin", "/delete-account", "/consent",
];

function AppRoutes() {
  const market = useCatalogueMarket();
  const [location, navigate] = useLocation();
  const [restoredCardPayment, setRestoredCardPayment] = useState<CardPaymentSnapshot>();
  const [recoveredCard, setRecoveredCard] = useState<RecoveredCard>();
  const { isAuthenticated } = useAuthContext();
  const [onboardingComplete, setOnboardingComplete] = useState(
    () => localStorage.getItem(ONBOARDING_KEY) === "true"
  );

  // Google Analytics — SPA route changes don't trigger a real page load,
  // so gtag never sees them unless we fire page_view manually here.
  useEffect(() => {
    trackPageView(location);
  }, [location]);

  // Remember the last page the visitor was on (path only, no query string), so
  // Login/Register can return them there. /login and /register are ignored by the helper.
  useEffect(() => {
    if (NO_RETURN_PREFIXES.some((p) => location === p || location.startsWith(p + "/"))) return;
    savePostLoginRedirect(location);
  }, [location]);

  // Listen for localStorage changes and location changes
  useEffect(() => {
    const checkOnboarding = () => {
      setOnboardingComplete(localStorage.getItem(ONBOARDING_KEY) === "true");
    };

    // Check on every location change
    checkOnboarding();

    // Listen for storage events (cross-tab)
    window.addEventListener("storage", checkOnboarding);
    
    return () => window.removeEventListener("storage", checkOnboarding);
  }, [location]);

  // Onboarding/splash screens disabled: a signed-out visitor landing on "/"
  // starts at the registration page instead (never Home, never onboarding).
  // Signed-in users go straight to Home. Uncomment the blocks below to restore.
  // if (!onboardingComplete && location === "/") {
  //   return <Onboarding />;
  // }
  if (!isAuthenticated && location === "/") {
    return <Redirect to="/register" />;
  }

  // Manual navigation to onboarding (also disabled)
  // if (location === "/onboarding") {
  //   return <Onboarding />;
  // }

  return (
    <>
    <Switch>
      <Route path="/" component={market !== "IN" ? Brands : Home} />
      <Route path="/distributor" component={DistributorLandingPage} />
      <Route path="/reseller" component={ResellerLandingPage} />
      <Route path="/reseller/dashboard" component={ResellerDashboard} />
      <Route path="/changepassword" component={ResellerResetPassword} />
      <Route path="/reseller/reset-password" component={ResellerResetPassword} />
      <Route path="/reseller/catalog" component={ResellerCatalog} />
      <Route path="/reseller/cart" component={ResellerCart} />
      <Route path="/corporate" component={CorporateLandingPage} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/brands" component={Brands} />
      <Route path="/brands/:id" component={market !== "IN" ? Brands : BrandDetailsPage} />
      <Route path="/categories" component={market !== "IN" ? Brands : Categories} />
      <Route path="/offers" component={market !== "IN" ? Brands : Offers} />
      <Route path="/voucher/:id" component={market !== "IN" ? Brands : VoucherDetails} />
      <Route path="/cart" component={Cart} />
      <Route path="/payment-result">
        <CardPaymentReturn fallback={<PaymentResult onCardReturn={card => {
          setRecoveredCard(card);
          navigate("/", { replace: true });
        }} />} onReturn={({ returnPath, ...checkout }) => {
          setRestoredCardPayment(checkout);
          navigate(returnPath, { replace: true });
        }} />
      </Route>
      <Route path="/orders" component={Orders} />
      <Route path="/my-orders" component={MyOrders} />
      <Route path="/my-orders/:orderNumber/checkout" component={OrderCheckout} />
      <Route path="/orders/:id" component={OrderDetails} />
      <Route path="/notifications" component={Notifications} />
      <Route path="/nearby" component={Nearby} />
      <Route path="/privacy" component={Privacy} />
      <Route path="/settings/privacy" component={SettingsPrivacy} />
      <Route path="/terms" component={Terms} />
      <Route path="/consent" component={Consent} />
      <Route path="/refund" component={Refund} />
      <Route path="/delete-account" component={DeleteAccount} />
      <Route path="/profile" component={Profile} />
      <Route path="/forgot-password" component={ForgotPassword} />
      <Route path="/reset-password" component={ResetPassword} />
      <Route path="/blogs" component={BlogPage} />
      <Route path="/blogs/:id" component={SingleBlogPage} />
      <Route path="/faq" component={FAQPage} />
      <Route path="/faq/:id" component={FAQTopicPage} />
      <Route path="/login-issues" component={LoginIssues} />
      <Route path="/bulk-purchase" component={BulkPurchase} />
      <Route path="/supercoin-voucher" component={SuperCoinVoucherPreview} />
      <Route path="/rewards" component={RewardsPage} />
      <Route path="/admin" component={AdminDashboard} />
      <Route component={NotFound} />
    </Switch>
    {recoveredCard && (
      <RecoveredCardPanel card={recoveredCard} onClose={() => setRecoveredCard(undefined)}
        onViewOrders={() => {
          setRecoveredCard(undefined);
          navigate("/orders");
        }} />
    )}
    {restoredCardPayment && (
      <PayUsingSheet {...restoredCardPayment} open restoredCardPayment
        onClose={() => setRestoredCardPayment(undefined)}
        onCardMethod={() => undefined}
        onPaid={() => {
          setRestoredCardPayment(undefined);
          navigate("/orders");
        }}
        onLeavePending={() => {
          setRestoredCardPayment(undefined);
          navigate("/orders");
        }}
      />
    )}
    </>
  );
}

// Support chat (Shebby) on every page except where it would get in the way.
const NO_SUPPORT_CHAT_PREFIXES = ["/admin", "/onboarding", "/login", "/register", "/forgot-password", "/reset-password"];

function GlobalSupportChat() {
  const [location] = useLocation();
  // Onboarding disabled — don't hide the chat for first-time visitors.
  // if (location === "/" && localStorage.getItem(ONBOARDING_KEY) !== "true") return null;
  if (NO_SUPPORT_CHAT_PREFIXES.some((p) => location === p || location.startsWith(p + "/"))) return null;
  return <SupportChatWidget />;
}

function RouteSkeleton() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl space-y-4 px-5 py-6" role="status">
      <span className="sr-only">Loading page</span>
      <div aria-hidden="true" className="h-10 w-36 animate-pulse rounded-lg bg-muted" />
      <div aria-hidden="true" className="h-40 animate-pulse rounded-2xl bg-muted" />
    </main>
  );
}

export default function App() {
  return (
    <WouterRouter hook={useBrowserLocation}>
      <ThemeProvider>
        <GuideProvider>
          <TooltipProvider>
            <AuthProvider>
              <NotificationProvider>
                <ConfigProvider>
                  <Suspense fallback={<RouteSkeleton />}>
                    <AppRoutes />
                  </Suspense>
                  <Toaster />
                  <CheckoutGateDialog />
                  <CookieConsentBanner />
                  <ConsentNoticeStep />
                  <GlobalSupportChat />
                  <FeedbackOrchestrator />
                  <TamperedOrderGuard />
                </ConfigProvider>
              </NotificationProvider>
            </AuthProvider>
          </TooltipProvider>
        </GuideProvider>
      </ThemeProvider>
    </WouterRouter>
  );
}
