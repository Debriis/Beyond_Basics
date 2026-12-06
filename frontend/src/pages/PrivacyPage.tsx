import { Link } from 'react-router-dom'
import { usePageTitle } from '../hooks/usePageTitle'
export function PrivacyPage() {
  usePageTitle('Privacy')
  return <section className="workspace-page privacy-page"><article><h1>Your information.</h1><p>Beyond Basic uses the details you provide to manage your account and handle your order requests.</p>
    <h2>Accounts and requests</h2><p>Your account email supports sign-in, account confirmation and password recovery. When you submit an order, we store your selected products, customization choices, name, contact details and delivery address so the studio can review and fulfil your request. Order status and customer-facing notes appear in your account.</p>
    <h2>Services used by the website</h2><p>Supabase provides account authentication and database storage. If you choose Google sign-in, Google shares your verified account identity with Supabase to sign you in. We do not request access to your Gmail messages or Google Drive files. Cloudflare Turnstile verifies form submissions. Fonts load from Google Fonts. Links to Instagram, WhatsApp and email open those services separately.</p>
    <h2>Browser storage</h2><p>The website stores your cart and sign-in session in your browser. A selection made before sign-in can be retained in the same browser so you can continue afterwards. Carts are separated by account on this device.</p>
    <h2>Project enquiries</h2><p>When you send a project enquiry, the studio stores your name, contact details, service selection and project description to respond and manage the conversation. Enquiries are accessible only to authorized administrators.</p><h2>Payments</h2><p>This website does not collect card or bank-account details. Submitting a request does not collect payment. Final pricing, delivery and payment arrangements are confirmed separately with the studio.</p>
    <h2>Questions or changes</h2><p>Order records remain stored unless removed by the studio. For questions about your information, or to request a correction or removal, email <a href="mailto:workwithmridul22@gmail.com">workwithmridul22@gmail.com</a>.</p><Link className="workspace-button secondary" to="/studio">Contact the studio</Link>
  </article></section>
}
