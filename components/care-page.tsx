import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { SupportLinks } from "./support-links";
import styles from "./care.module.css";

type Topic = [string, string, string, string];
type Guide = {
  label: string;
  title: string;
  intro: string;
  photo: string;
  notice: string;
  topics: Topic[];
};
const pages: Record<string, Guide> = {
  "privacy-policy": {
    label: "Your information",
    title: "Privacy policy",
    intro:
      "Find out where information appears in the store, what stays on this device and which account controls you can use.",
    photo: "2530",
    notice:
      "Preview notice. The complete privacy policy still needs business review. Data retention, service providers, formal rights requests and a privacy contact have not been confirmed. Do not enter personal data for testing.",
    topics: [
      [
        "Account and address",
        "Sign-in uses your email. Your profile is where you can review the name, mobile number and delivery address associated with your account. Check these fields before using checkout.",
        "Review my profile",
        "/account/profile",
      ],
      [
        "Cart and saved items",
        "The cart uses this browser’s local storage. Remove items before leaving a shared device. Your signed-in wishlist and saved builds are separate from your cart, so review them from your account.",
        "View my account",
        "/account",
      ],
      [
        "Quote requests and reviews",
        "The quote form asks for your intended use, budget, timing and contact details. An approved review may display your first name, rating and review text publicly. Leave out phone numbers, email addresses and order references.",
        "Read the FAQs",
        "/faq",
      ],
      [
        "Privacy questions",
        "For a question about account information, note the feature involved and what you need corrected. Never include passwords, one-time codes or card details. Check contact availability before sharing information.",
        "Contact options",
        "/contact",
      ],
    ],
  },
  terms: {
    label: "Using the store",
    title: "Terms of service",
    intro:
      "Understand catalogue labels, configuration estimates and the limits of this storefront preview.",
    photo: "view-2519",
    notice:
      "This preview does not create a contract or accept orders. Quanta must approve the terms of sale, pricing, account use and warranty before launch.",
    topics: [
      [
        "Product listings",
        "Use the full model number to distinguish similar products. Sample listings are for demonstration. A representative image can show a different finish or configuration. Check the written specifications before choosing a part.",
        "Browse hardware",
        "/shop",
      ],
      [
        "Custom configurations",
        "A starter build is an example. The total changes with your selection. Compatibility checks depend on available specifications, and the 3D preview illustrates placement. Verify physical clearances and connectors separately.",
        "Explore Build Lab",
        "/pc-builder",
      ],
      [
        "Pricing and checkout",
        "Adding a product to the cart lets you compare quantities and totals. It does not confirm a purchase. Check the price, variant and delivery information together before proceeding.",
        "Review cart",
        "/cart",
      ],
      [
        "After purchase",
        "Delivery arrangements, cancellations, returns and manufacturer warranty claims are separate topics. Review their current status before relying on any particular service.",
        "Returns and warranty",
        "/return-policy",
      ],
    ],
  },
  "shipping-policy": {
    label: "Orders and delivery",
    title: "Shipping policy",
    intro:
      "Check your delivery details, understand the order summary and know where to find order information.",
    photo: "2541",
    notice:
      "Shipping rates, delivery estimates, serviceable PIN codes and carrier terms are pending confirmation. The preview cannot promise a delivery date.",
    topics: [
      [
        "Check your address",
        "Review the flat or building number, street, locality, city, state and PIN code together. A saved address does not establish delivery availability for that location.",
        "Manage delivery details",
        "/account/profile",
      ],
      [
        "Review your shipment",
        "Check whether your cart contains individual parts or a complete system. Review quantities and the shipping line separately from the hardware subtotal. A pending rate does not mean free shipping.",
        "Open my cart",
        "/cart",
      ],
      [
        "Find an order",
        "Sign in with the account used for the purchase. Open the relevant order to review its recorded status and any available delivery information. Keep the order reference handy for questions.",
        "View order history",
        "/account/orders",
      ],
      [
        "When a parcel arrives",
        "Check the packaging and compare the model numbers with the order. If a parcel looks damaged, photograph the outer box and contents and keep the packaging while you seek guidance.",
        "See returns guidance",
        "/return-policy",
      ],
    ],
  },
  "return-policy": {
    label: "After purchase",
    title: "Returns & warranty",
    intro:
      "Use this guide to distinguish order changes, delivery problems and product faults.",
    photo: "2527",
    notice:
      "Return windows, eligibility, exclusions, cancellation rules, refund timing and warranty procedures are pending approval. These preparation steps do not guarantee a claim.",
    topics: [
      [
        "Cancellation or order change",
        "Check the recorded order status first. Note the order number and the specific item or quantity you want changed. A request alone does not confirm cancellation.",
        "Find an order",
        "/account/orders",
      ],
      [
        "Incorrect or damaged product",
        "Compare the model on the packaging with the invoice. Keep photographs of the package, product and included accessories. Avoid powering on visibly damaged equipment.",
        "Delivery guidance",
        "/shipping-policy",
      ],
      [
        "Warranty and technical issues",
        "Record the product model, serial number and symptoms. Keep your invoice and note which components were installed when the problem occurred. Warranty terms may differ by model and manufacturer.",
        "Contact options",
        "/contact",
      ],
      [
        "Refund enquiries",
        "Have the order reference, item and any prior correspondence ready. Keep payment credentials private. Check the current status before assuming that a refund has been approved or issued.",
        "View my account",
        "/account",
      ],
    ],
  },
  contact: {
    label: "Customer support",
    title: "How can we help?",
    intro:
      "Choose the right starting point for a parts question, an existing order or help with your account.",
    photo: "view-2549",
    notice:
      "This preview has no confirmed support hours or direct contact channel. Please do not submit personal details. The tools below are available for browsing.",
    topics: [
      [
        "Choosing parts",
        "Start with the games or applications you use, your display resolution and a budget for the tower. Include the model numbers of any parts you plan to reuse.",
        "Plan my PC",
        "/#plan",
      ],
      [
        "Checking a configuration",
        "Build Lab lets you compare parts, monitor the running total and review compatibility notes. Check items marked as missing specifications before choosing the final combination.",
        "Open Build Lab",
        "/pc-builder",
      ],
      [
        "Order and delivery help",
        "Use your order history to locate the item and order reference. For a delivery concern, compare the saved address with the details recorded on that order.",
        "My orders",
        "/account/orders",
      ],
      [
        "Account access",
        "If you recently registered, check your inbox for a confirmation email. Return to the sign-in page with the same email address. Keep your password and verification codes private.",
        "Sign in",
        "/login",
      ],
    ],
  },
  faq: {
    label: "Help centre",
    title: "Frequently asked questions",
    intro:
      "Practical answers for comparing hardware, saving a build and reviewing your cart.",
    photo: "view-2544",
    notice:
      "This is a development preview. Catalogue and inventory can include sample data. Ordering and payments are disabled until the store integrations are configured.",
    topics: [
      [
        "How do I compare two parts?",
        "Choose a category, narrow the list using brand or price and select Compare on the products you want to review. Compare exact model numbers as well as capacity or clock speed.",
        "Compare hardware",
        "/shop",
      ],
      [
        "How does Build Lab check parts?",
        "It uses available socket, memory, form factor, graphics card clearance, cooler socket, storage interface and power attributes. Missing specifications remain unverified. Check the manufacturer’s dimensions for your exact models.",
        "Choose components",
        "/pc-builder",
      ],
      [
        "Can I return to a saved PC?",
        "Sign in to the account you used to save it. Open Saved builds, choose a configuration and review current prices and stock before continuing.",
        "Saved builds",
        "/account/saved-builds",
      ],
      [
        "Are the photos of real builds?",
        "Afterglow is a photographed customer PC. The starter configurations show reference photos, and the interactive cabinet is illustrative. For a specific part, check its listing and photo notes.",
        "Explore Afterglow",
        "/recent-builds",
      ],
      [
        "Are prices and stock final?",
        "Sample stock and prices are for testing. Use the catalogue to explore configurations, then confirm availability and pricing before relying on a total.",
        "Shopping terms",
        "/terms",
      ],
      [
        "Can I place an order?",
        "The preview lets you explore the cart and checkout journey. It does not accept real orders or payments.",
        "Review cart",
        "/cart",
      ],
    ],
  },
};
export function CarePage({ page }: { page: string }) {
  const data = pages[page];
  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <Image
          src={"/afterglow/" + data.photo + ".webp"}
          fill
          priority
          sizes="100vw"
          alt=""
        />
        <div className="shell">
          <nav aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={14} />
            {data.label}
          </nav>
          <h1>{data.title}</h1>
          <p>{data.intro}</p>
        </div>
      </section>
      <div className="shell">
        <div className={styles.layout}>
          <nav className={styles.index} aria-label="On this page">
            <strong>On this page</strong>
            {data.topics.map(([title], i) => (
              <a href={"#topic-" + (i + 1)} key={title}>
                <span>0{i + 1}</span>
                {title}
              </a>
            ))}
          </nav>
          <article>
            <aside>{data.notice}</aside>
            {data.topics.map(([title, copy, cta, url], i) => (
              <section id={"topic-" + (i + 1)} key={title}>
                <h2>{title}</h2>
                <p>{copy}</p>
                <Link href={url}>
                  {cta}
                  <ArrowUpRight size={17} />
                </Link>
              </section>
            ))}
          </article>
        </div>
        <SupportLinks />
      </div>
    </div>
  );
}
