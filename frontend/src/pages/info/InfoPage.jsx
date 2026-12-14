// Editable informational pages. Policy texts are SAMPLE content and must be reviewed
// (ideally by a legal professional) and adapted to the real business before going live.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ChevronDown, Gem, Leaf, Sparkles, Users } from 'lucide-react';
import { useSettingsStore } from '../../store/uiStore';
import { useDocumentTitle } from '../../hooks/useApi';
import { money, cn } from '../../utils/format';

const SampleNotice = () => (
  <div className="mb-8 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
    <p>
      <strong>Sample policy text.</strong> This page contains placeholder content for demonstration. It is not a finalised legal policy and must be reviewed and replaced
      with the store's actual terms before the website is used commercially.
    </p>
  </div>
);

function Faq() {
  const s = useSettingsStore((st) => st.settings);
  const [open, setOpen] = useState(0);
  const faqs = [
    ['How long does delivery take?', `Standard delivery usually takes 3-5 business days and express delivery 1-2 business days after dispatch. Standard shipping is free on orders over ${money(s?.freeShippingThreshold ?? 10000)}.`],
    ['Which payment methods do you accept?', 'We accept major credit and debit cards through our secure payment partner Stripe (when enabled), as well as cash on delivery.'],
    ['How can I track my order?', 'Sign in and open My account → Orders. Each order shows a live progress tracker and, once shipped, a tracking number.'],
    ['Can I cancel my order?', 'Yes. You can cancel any order that has not shipped yet from your order page. Card payments are refunded automatically to the original payment method.'],
    ['What is your returns policy?', 'Unused items in their original packaging can be returned within 30 days of delivery. See our Returns & Refunds policy for details.'],
    ['Do you ship internationally?', 'We currently ship to selected countries. Delivery options and costs are shown at checkout.'],
    ['How do I use a coupon code?', 'Enter your code in the coupon box in your cart or at checkout. The discount is validated and applied instantly.'],
    ['Is my personal information secure?', 'Yes. Passwords are encrypted, sessions use secure cookies, and card details are handled by Stripe and never stored on our servers.'],
  ];
  return (
    <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
      {faqs.map(([q, a], i) => (
        <div key={q}>
          <button className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-semibold" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
            {q}
            <ChevronDown className={cn('h-5 w-5 shrink-0 transition', open === i && 'rotate-180')} />
          </button>
          {open === i && <p className="px-6 pb-5 leading-7 text-zinc-600 dark:text-zinc-400">{a}</p>}
        </div>
      ))}
    </div>
  );
}

function About() {
  const values = [
    { icon: Gem, title: 'Quality first', text: 'Every product is selected for craftsmanship, durability and design.' },
    { icon: Leaf, title: 'Responsible sourcing', text: 'We favour partners who use recycled materials and fair labour practices.' },
    { icon: Users, title: 'Customer obsessed', text: 'Fast delivery, easy returns and real people ready to help.' },
    { icon: Sparkles, title: 'Thoughtfully curated', text: 'Fewer, better things across fashion, tech, beauty and home.' },
  ];
  return (
    <>
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="text-lg leading-8 text-zinc-600 dark:text-zinc-400">
            LAYLA began with a simple idea: shopping online should feel as considered as visiting your favourite boutique. We bring together carefully chosen
            products from independent makers and trusted brands, so you can spend less time searching and more time enjoying.
          </p>
          <p className="mt-5 leading-8 text-zinc-600 dark:text-zinc-400">
            From everyday essentials to statement pieces, every item in our collection is chosen for its quality, design and value. Our team tests products,
            reads every review and works closely with suppliers to make sure what arrives at your door is something you'll love.
          </p>
          <Link to="/shop" className="btn-primary mt-8">Explore the collection</Link>
        </div>
        <img src="https://images.unsplash.com/photo-1556740738-b6a63e27c4df?auto=format&fit=crop&w=1200&q=80" alt="Our team preparing orders" className="aspect-[4/3] w-full rounded-3xl object-cover" />
      </div>
      <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {values.map(({ icon: Icon, title, text }) => (
          <div key={title} className="card p-6">
            <Icon className="h-6 w-6 text-brand-600" />
            <p className="mt-4 font-semibold">{title}</p>
            <p className="mt-2 text-sm text-zinc-500">{text}</p>
          </div>
        ))}
      </div>
    </>
  );
}

const policy = (sections) => () => (
  <div className="prose-legal max-w-3xl">
    <SampleNotice />
    {sections.map(([h, body]) => (
      <section key={h}>
        <h2>{h}</h2>
        {Array.isArray(body) ? (
          <ul>
            {body.map((li) => (
              <li key={li}>{li}</li>
            ))}
          </ul>
        ) : (
          <p>{body}</p>
        )}
      </section>
    ))}
  </div>
);

const PAGES = {
  about: { title: 'About LAYLA', eyebrow: 'Our story', Body: About },
  faq: { title: 'Frequently asked questions', eyebrow: 'Help centre', Body: Faq },
  privacy: {
    title: 'Privacy policy',
    eyebrow: 'Legal',
    Body: policy([
      ['Information we collect', ['Account details such as your name, email address and phone number.', 'Order details including shipping and billing addresses.', 'Technical data such as device type and pages visited, used to keep the site secure and working.']],
      ['How we use your information', ['To process and deliver your orders and keep you updated about them.', 'To provide customer support and respond to enquiries.', 'To send marketing emails only where you have opted in. You may unsubscribe at any time.']],
      ['Payments', 'Card payments are processed by our payment provider. We never store full card numbers on our systems.'],
      ['Data retention', 'We keep personal data only for as long as necessary to provide our services and meet legal obligations.'],
      ['Your rights', 'Depending on where you live, you may have the right to access, correct or delete your personal data. Contact us to make a request.'],
    ]),
  },
  terms: {
    title: 'Terms & conditions',
    eyebrow: 'Legal',
    Body: policy([
      ['Using this website', 'By accessing the store you agree to these terms. Please do not misuse the website or attempt to access it in unauthorised ways.'],
      ['Orders and pricing', 'All orders are subject to availability and confirmation. Prices are verified when your order is placed. We reserve the right to cancel orders affected by obvious pricing errors and will refund any payment taken.'],
      ['Accounts', 'You are responsible for keeping your login credentials confidential and for all activity under your account.'],
      ['Intellectual property', 'All content on this site, including text, graphics and logos, belongs to the store or its licensors.'],
      ['Limitation of liability', 'To the extent permitted by law, we are not liable for indirect or consequential losses arising from use of the website.'],
    ]),
  },
  shipping: {
    title: 'Shipping policy',
    eyebrow: 'Customer care',
    Body: policy([
      ['Processing time', 'Orders are usually processed within 1-2 business days. You will receive an update when your order ships.'],
      ['Delivery options', ['Standard delivery: 3-5 business days, free over the free-shipping threshold shown at checkout.', 'Express delivery: 1-2 business days for a flat fee.']],
      ['Tracking', 'A tracking number is shown on your order page once your parcel has been dispatched.'],
      ['Delays', 'Occasionally deliveries may be delayed due to carrier issues or high demand. We will keep you informed.'],
    ]),
  },
  returns: {
    title: 'Returns & refunds',
    eyebrow: 'Customer care',
    Body: policy([
      ['30-day returns', 'You may return unused items in their original condition and packaging within 30 days of delivery.'],
      ['Non-returnable items', ['Opened beauty and personal care products for hygiene reasons.', 'Gift cards and final-sale items.']],
      ['How to return', 'Contact our support team with your order number and we will send you return instructions.'],
      ['Refunds', 'Approved refunds are issued to the original payment method within 5-10 business days of us receiving the item. Cash on delivery orders are refunded by bank transfer or store credit.'],
    ]),
  },
};

export default function InfoPage({ page }) {
  const { title, eyebrow, Body } = PAGES[page];
  useDocumentTitle(title);
  return (
    <div className="container-x py-14">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="section-title mb-10 mt-2">{title}</h1>
      <Body />
    </div>
  );
}
