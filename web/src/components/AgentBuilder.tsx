"use client";

import { useMemo, useState } from "react";
import {
  AgentConfig,
  AgentResponse,
  AutomationSettings,
  Faq,
  Product,
  computeReadiness,
  generateAgentResponse,
} from "@/lib/agent";

type ConversationMessage = {
  id: string;
  role: "customer" | "agent";
  content: string;
  timestamp: string;
  intent?: AgentResponse["intent"];
  confidence?: number;
};

const createId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

const initialConfig: AgentConfig = {
  businessName: "Luminous Décor",
  industry: "Smart Lighting",
  primaryOffering: "Home lighting bundles",
  usp: "Complimentary same-day installation across the city on every bundle.",
  welcomeMessage:
    "I'm Lumi, your personal WhatsApp assistant for all things lighting. I'd love to help you pick the perfect ambience.",
  closingLine: "Just say the word when you're ready and I'll handle the rest.",
  tone: "Warm Consultant",
  shippingPolicy:
    "We deliver across Lagos within 24 hours. Orders above ₦120,000 enjoy free installation & delivery.",
  returnPolicy:
    "We offer a 30-day hassle-free return on manufacturing issues. We'll send a technician within 24 hours to inspect and resolve.",
  supportHours: "Mon - Sat • 9am to 9pm WAT",
  paymentOptions: ["Bank transfer", "Paystack link", "POS on delivery"],
  automations: {
    leadCapture: true,
    followUp: true,
    orderConfirmation: true,
    escalation: true,
    broadcast: false,
  },
  products: [
    {
      id: createId(),
      name: "Aurora Starter Bundle",
      price: "₦89,900",
      stock: 22,
      description:
        "Smart ambient bulbs, mobile app control and voice assistant setup.",
      tags: ["starter", "bundle", "smart", "ambient"],
      highlight: "Perfect for apartments and first-time smart lighting setups.",
    },
    {
      id: createId(),
      name: "Pro Studio Track",
      price: "₦159,500",
      stock: 8,
      description:
        "High-output track lighting with adjustable heads and warm-to-cool control.",
      tags: ["studio", "office", "track", "bundle"],
      highlight: "Great for content creators needing flexible lighting scenes.",
    },
  ],
  faqs: [
    {
      id: createId(),
      question: "Do you handle installation?",
      answer:
        "Absolutely! Every bundle includes professional installation. Our team schedules within 24 hours of confirming payment.",
      tags: ["installation", "setup", "service"],
    },
    {
      id: createId(),
      question: "Can I control the lights from my phone?",
      answer:
        "Yes, all bundles connect to the Luminous mobile app with scenes, schedulers, and integration with Alexa or Google Home.",
      tags: ["app", "control", "automation"],
    },
  ],
  escalations: [
    {
      id: createId(),
      title: "Customer Success Lead",
      description: "Oversees escalations when installation is delayed > 24h.",
    },
    {
      id: createId(),
      title: "Technical Support",
      description: "Troubleshoots hardware issues and advanced integrations.",
    },
  ],
};

const samplePrompts = [
  "Hey! What's the price for your starter pack and how soon can it be delivered?",
  "I already ordered yesterday but the installation team hasn't called yet.",
  "Do you have anything suitable for a photo studio? Need cool to warm lighting.",
  "Can I pay in instalments or do you only accept bank transfers?",
  "Thanks, that helps. I'll confirm with my partner.",
];

const automationCopy: Record<
  keyof AutomationSettings,
  { title: string; description: string }
> = {
  leadCapture: {
    title: "Smart lead capture",
    description: "Collects name, email and intent once interest is detected.",
  },
  followUp: {
    title: "Auto follow-up",
    description: "Schedules check-ins for warm leads that go quiet.",
  },
  orderConfirmation: {
    title: "Order confirmation",
    description: "Sends receipts, delivery steps and installation calendar.",
  },
  escalation: {
    title: "Priority escalation",
    description: "Notifies humans instantly for VIPs or negative sentiment.",
  },
  broadcast: {
    title: "Campaign broadcasts",
    description: "Build segmented lists for product drops and seasonal promos.",
  },
};

const inputClass =
  "w-full rounded-2xl border border-[var(--border)] bg-white/80 px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:bg-slate-900/70 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-500/40";

export function AgentBuilder() {
  const [config, setConfig] = useState<AgentConfig>(initialConfig);
  const [message, setMessage] = useState("");
  const [lastResponse, setLastResponse] = useState<AgentResponse | null>(null);
  const [conversation, setConversation] = useState<ConversationMessage[]>([
    {
      id: createId(),
      role: "agent",
      content: initialConfig.welcomeMessage,
      timestamp: new Date().toISOString(),
      intent: "greeting",
      confidence: 0.82,
    },
  ]);

  const [productDraft, setProductDraft] = useState({
    name: "",
    price: "",
    stock: 5,
    description: "",
    tags: "",
    highlight: "",
  });

  const [faqDraft, setFaqDraft] = useState({
    question: "",
    answer: "",
    tags: "",
  });

  const readiness = useMemo(() => computeReadiness(config), [config]);

  const handleSend = (raw?: string) => {
    const outgoing = (raw ?? message).trim();
    if (!outgoing) return;

    const customerMessage: ConversationMessage = {
      id: createId(),
      role: "customer",
      content: outgoing,
      timestamp: new Date().toISOString(),
    };

    const agentReply = generateAgentResponse(config, outgoing);

    const agentMessage: ConversationMessage = {
      id: createId(),
      role: "agent",
      content: agentReply.reply,
      timestamp: new Date().toISOString(),
      intent: agentReply.intent,
      confidence: agentReply.confidence,
    };

    setConversation((prev) => [...prev, customerMessage, agentMessage]);
    setLastResponse(agentReply);
    setMessage("");
  };

  const toggleAutomation = (key: keyof AutomationSettings) => {
    setConfig((prev) => ({
      ...prev,
      automations: { ...prev.automations, [key]: !prev.automations[key] },
    }));
  };

  const addProduct = () => {
    if (!productDraft.name.trim()) return;
    const newProduct: Product = {
      id: createId(),
      name: productDraft.name.trim(),
      price: productDraft.price.trim(),
      stock: Number(productDraft.stock) || 0,
      description: productDraft.description.trim(),
      tags: productDraft.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      highlight: productDraft.highlight.trim() || "Customer-loved bestseller.",
    };

    setConfig((prev) => ({
      ...prev,
      products: [newProduct, ...prev.products],
    }));

    setProductDraft({
      name: "",
      price: "",
      stock: 5,
      description: "",
      tags: "",
      highlight: "",
    });
  };

  const removeProduct = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      products: prev.products.filter((product) => product.id !== id),
    }));
  };

  const addFaq = () => {
    if (!faqDraft.question.trim() || !faqDraft.answer.trim()) return;

    const newFaq: Faq = {
      id: createId(),
      question: faqDraft.question.trim(),
      answer: faqDraft.answer.trim(),
      tags: faqDraft.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    };

    setConfig((prev) => ({
      ...prev,
      faqs: [newFaq, ...prev.faqs],
    }));

    setFaqDraft({
      question: "",
      answer: "",
      tags: "",
    });
  };

  const removeFaq = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      faqs: prev.faqs.filter((faq) => faq.id !== id),
    }));
  };

  return (
    <section className="space-y-10 pb-20">
      <header className="rounded-3xl border border-white/40 bg-white/70 p-10 shadow-2xl ring-1 ring-slate-100/40 backdrop-blur-2xl dark:border-slate-800/60 dark:bg-slate-900/70 dark:ring-slate-800">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-4">
            <span className="badge">WhatsApp Agent Studio</span>
            <h1 className="text-3xl font-semibold text-slate-900 md:text-4xl dark:text-white">
              Launch an agent that closes sales and supports customers in real-time.
            </h1>
            <p className="max-w-2xl text-base text-slate-500 dark:text-slate-300">
              Design the persona, drop in your product playbooks, wire up automations,
              then test conversations instantly. When you&apos;re happy, ship it straight to
              WhatsApp or Vercel Edge Functions.
            </p>
            <div className="flex flex-wrap gap-3 text-sm text-slate-600 dark:text-slate-200">
              <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-blue-700 ring-1 ring-blue-200 dark:bg-blue-500/10 dark:text-blue-200">
                ⚡ Realtime responses
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-200">
                📈 Sales automations
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-fuchsia-50 px-3 py-1 text-fuchsia-700 ring-1 ring-fuchsia-200 dark:bg-fuchsia-500/10 dark:text-fuchsia-200">
                🛟 Human handoffs
              </span>
            </div>
          </div>
          <div className="flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-500/10 via-white to-white p-6 text-blue-900 shadow-lg dark:border-blue-900/40 dark:from-blue-500/10 dark:via-slate-900 dark:to-slate-900">
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-semibold tracking-tight">
                {readiness.readiness}%
              </span>
              <span className="text-sm uppercase tracking-widest text-blue-600 dark:text-blue-300">
                Ready for go-live
              </span>
            </div>
            <p className="text-sm text-blue-700/80 dark:text-blue-200">
              Configure the remaining plays to hit 100% readiness. All updates sync to
              your agent instantly.
            </p>
            <button
              type="button"
              className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400"
            >
              Push to WhatsApp Sandbox
            </button>
          </div>
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <div className="glass-panel space-y-6">
            <div className="space-y-2">
              <span className="badge">Step 1 • Persona</span>
              <h2 className="section-title">Agent persona</h2>
              <p className="section-description">
                Shape how your WhatsApp agent introduces the brand, handles tone and
                closes conversations.
              </p>
            </div>

            <div className="grid gap-4">
              <div>
                <label className="flex flex-col gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                  Business name
                  <input
                    className={inputClass}
                    value={config.businessName}
                    onChange={(event) =>
                      setConfig((prev) => ({
                        ...prev,
                        businessName: event.target.value,
                      }))
                    }
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="flex flex-col gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                  Industry focus
                  <input
                    className={inputClass}
                    value={config.industry}
                    onChange={(event) =>
                      setConfig((prev) => ({
                        ...prev,
                        industry: event.target.value,
                      }))
                    }
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                  Core offering
                  <input
                    className={inputClass}
                    value={config.primaryOffering}
                    onChange={(event) =>
                      setConfig((prev) => ({
                        ...prev,
                        primaryOffering: event.target.value,
                      }))
                    }
                  />
                </label>
              </div>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                Unique value promise
                <input
                  className={inputClass}
                  value={config.usp}
                  onChange={(event) =>
                    setConfig((prev) => ({
                      ...prev,
                      usp: event.target.value,
                    }))
                  }
                />
              </label>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="flex flex-col gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                  Tone profile
                  <select
                    className={`${inputClass} appearance-none bg-[url('data:image/svg+xml;utf8,<svg fill=%22%2364748b%22 height=%2210%22 viewBox=%220 0 24 24%22 width=%2210%22 xmlns=%22http://www.w3.org/2000/svg%22><path d=%22M7 10l5 5 5-5z%22/></svg>')] bg-[length:12px] bg-[position:calc(100%-1.25rem)_center] bg-no-repeat pr-10`}
                    value={config.tone}
                    onChange={(event) =>
                      setConfig((prev) => ({
                        ...prev,
                        tone: event.target.value as AgentConfig["tone"],
                      }))
                    }
                  >
                    <option value="Warm Consultant">Warm Consultant</option>
                    <option value="Direct Sales">Direct Sales</option>
                    <option value="Playful Buddy">Playful Buddy</option>
                  </select>
                </label>
                <label className="flex flex-col gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                  Support hours
                  <input
                    className={inputClass}
                    value={config.supportHours}
                    onChange={(event) =>
                      setConfig((prev) => ({
                        ...prev,
                        supportHours: event.target.value,
                      }))
                    }
                  />
                </label>
              </div>

              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                Welcome message
                <textarea
                  className={`${inputClass} min-h-[100px]`}
                  value={config.welcomeMessage}
                  onChange={(event) =>
                    setConfig((prev) => ({
                      ...prev,
                      welcomeMessage: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                Conversation closer
                <textarea
                  className={`${inputClass} min-h-[80px]`}
                  value={config.closingLine}
                  onChange={(event) =>
                    setConfig((prev) => ({
                      ...prev,
                      closingLine: event.target.value,
                    }))
                  }
                />
              </label>
            </div>
          </div>

          <div className="glass-panel space-y-6">
            <div className="space-y-2">
              <span className="badge">Step 2 • Operations</span>
              <h2 className="section-title">Policies & ops</h2>
              <p className="section-description">
                Document the critical service policies your agent needs at its fingertips.
              </p>
            </div>
            <div className="grid gap-4">
              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                Delivery & logistics policy
                <textarea
                  className={`${inputClass} min-h-[110px]`}
                  value={config.shippingPolicy}
                  onChange={(event) =>
                    setConfig((prev) => ({
                      ...prev,
                      shippingPolicy: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                Returns & escalation policy
                <textarea
                  className={`${inputClass} min-h-[110px]`}
                  value={config.returnPolicy}
                  onChange={(event) =>
                    setConfig((prev) => ({
                      ...prev,
                      returnPolicy: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                Accepted payment options
                <input
                  className={inputClass}
                  value={config.paymentOptions.join(", ")}
                  onChange={(event) =>
                    setConfig((prev) => ({
                      ...prev,
                      paymentOptions: event.target.value
                        .split(",")
                        .map((option) => option.trim())
                        .filter(Boolean),
                    }))
                  }
                />
              </label>
            </div>
          </div>

          <div className="glass-panel space-y-6">
            <div className="space-y-2">
              <span className="badge">Step 3 • Automations</span>
              <h2 className="section-title">Automation layer</h2>
              <p className="section-description">
                Toggle core workflows. We&apos;ll call the right Edge Function or webhook
                when these triggers fire.
              </p>
            </div>

            <div className="space-y-3">
              {(
                Object.keys(automationCopy) as Array<keyof AutomationSettings>
              ).map((key) => (
                <button
                  type="button"
                  key={key}
                  onClick={() => toggleAutomation(key)}
                  className={`w-full rounded-2xl border px-4 py-4 text-left transition ${
                    config.automations[key]
                      ? "border-blue-200 bg-blue-500/10 ring-2 ring-blue-300/60 dark:border-blue-500/40 dark:bg-blue-500/10 dark:ring-blue-500/50"
                      : "border-[var(--border)] bg-white/70 hover:border-blue-200 hover:bg-blue-500/5 dark:bg-slate-900/50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-lg ${
                        config.automations[key]
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-200"
                      }`}
                    >
                      {config.automations[key] ? "✓" : "•"}
                    </span>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {automationCopy[key].title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-300">
                        {automationCopy[key].description}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="glass-panel space-y-6">
            <div className="space-y-2">
              <span className="badge">Step 4 • Catalog</span>
              <h2 className="section-title">Product playbooks</h2>
              <p className="section-description">
                Teach your agent the sales angles that close deals. Add products, bundles
                or services with positioning hooks.
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid gap-3">
                <input
                  placeholder="Product or bundle name"
                  className={inputClass}
                  value={productDraft.name}
                  onChange={(event) =>
                    setProductDraft((prev) => ({ ...prev, name: event.target.value }))
                  }
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    placeholder="Price e.g. ₦89,900"
                    className={inputClass}
                    value={productDraft.price}
                    onChange={(event) =>
                      setProductDraft((prev) => ({ ...prev, price: event.target.value }))
                    }
                  />
                  <input
                    placeholder="Stock"
                    type="number"
                    min={0}
                    className={inputClass}
                    value={productDraft.stock}
                    onChange={(event) =>
                      setProductDraft((prev) => ({
                        ...prev,
                        stock: Number(event.target.value),
                      }))
                    }
                  />
                </div>
                <textarea
                  placeholder="What makes this offering perfect? Positioning and benefits."
                  className={`${inputClass} min-h-[90px]`}
                  value={productDraft.description}
                  onChange={(event) =>
                    setProductDraft((prev) => ({
                      ...prev,
                      description: event.target.value,
                    }))
                  }
                />
                <textarea
                  placeholder="Highlight line used in pitches"
                  className={`${inputClass} min-h-[70px]`}
                  value={productDraft.highlight}
                  onChange={(event) =>
                    setProductDraft((prev) => ({
                      ...prev,
                      highlight: event.target.value,
                    }))
                  }
                />
                <input
                  placeholder="Tags (comma separated e.g. starter, smart, warm)"
                  className={inputClass}
                  value={productDraft.tags}
                  onChange={(event) =>
                    setProductDraft((prev) => ({
                      ...prev,
                      tags: event.target.value,
                    }))
                  }
                />
                <button
                  type="button"
                  onClick={addProduct}
                  className="mt-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/20 transition hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900"
                >
                  + Add playbook entry
                </button>
              </div>

              <div className="space-y-4">
                {config.products.map((product) => (
                  <article
                    key={product.id}
                    className="rounded-2xl border border-slate-200/60 bg-white/70 p-4 shadow-sm transition hover:border-blue-200 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {product.name}
                        </h3>
                        <p className="text-xs uppercase tracking-wide text-blue-600 dark:text-blue-300">
                          {product.price} • Stock: {product.stock}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeProduct(product.id)}
                        className="text-xs font-medium text-slate-400 transition hover:text-rose-500"
                      >
                        Remove
                      </button>
                    </div>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                      {product.description}
                    </p>
                    <p className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                      {product.highlight}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {product.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:bg-slate-800 dark:text-slate-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>

          <div className="glass-panel space-y-6">
            <div className="space-y-2">
              <span className="badge">Step 5 • Knowledge</span>
              <h2 className="section-title">FAQ knowledge</h2>
              <p className="section-description">
                Drop in the blockers your team answers daily. The agent learns these
                instantly.
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid gap-3">
                <textarea
                  placeholder="Frequent customer question"
                  className={`${inputClass} min-h-[70px]`}
                  value={faqDraft.question}
                  onChange={(event) =>
                    setFaqDraft((prev) => ({ ...prev, question: event.target.value }))
                  }
                />
                <textarea
                  placeholder="Trusted answer or playbook response"
                  className={`${inputClass} min-h-[100px]`}
                  value={faqDraft.answer}
                  onChange={(event) =>
                    setFaqDraft((prev) => ({ ...prev, answer: event.target.value }))
                  }
                />
                <input
                  placeholder="Tags e.g. installation, delivery"
                  className={inputClass}
                  value={faqDraft.tags}
                  onChange={(event) =>
                    setFaqDraft((prev) => ({ ...prev, tags: event.target.value }))
                  }
                />
                <button
                  type="button"
                  onClick={addFaq}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-600"
                >
                  + Add FAQ card
                </button>
              </div>

              <div className="space-y-3">
                {config.faqs.map((faq) => (
                  <article
                    key={faq.id}
                    className="rounded-2xl border border-slate-200/60 bg-white/70 p-4 shadow-sm transition hover:border-emerald-200 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-200">
                        {faq.question}
                      </h3>
                      <button
                        type="button"
                        onClick={() => removeFaq(faq.id)}
                        className="text-xs font-medium text-slate-400 transition hover:text-rose-500"
                      >
                        Remove
                      </button>
                    </div>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                      {faq.answer}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {faq.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-200"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="glass-panel space-y-6">
            <div className="space-y-2">
              <span className="badge">Intelligence</span>
              <h2 className="section-title">Readiness dashboard</h2>
              <p className="section-description">
                Track how complete the agent is before handing to customers.
              </p>
            </div>

            <div className="flex flex-col gap-4">
              {readiness.breakdown.map((item) => {
                const percent = Math.min(100, Math.round((item.value / item.max) * 100));
                return (
                  <div key={item.label} className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-300">
                      <span>{item.label}</span>
                      <span>{percent}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/60 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 via-blue-400 to-blue-300 dark:from-blue-500 dark:to-cyan-400"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="glass-panel flex flex-col gap-6">
            <div className="space-y-2">
              <span className="badge">Conversation lab</span>
              <h2 className="section-title">Simulate WhatsApp chats</h2>
              <p className="section-description">
                Fire sample prompts or type your own. We&apos;ll mirror the agent&apos;s current
                knowledge and automations.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {samplePrompts.map((prompt) => (
                <button
                  type="button"
                  key={prompt}
                  onClick={() => handleSend(prompt)}
                  className="rounded-full border border-blue-200 bg-blue-500/10 px-4 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-500/20 dark:border-blue-500/40 dark:bg-blue-500/10 dark:text-blue-200"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/70 bg-white/80 p-4 shadow-inner dark:border-slate-800/80 dark:bg-slate-950/60">
              <div className="flex items-center justify-between text-xs uppercase tracking-widest text-slate-400">
                <span>Conversation preview</span>
                <span className="font-semibold text-slate-500 dark:text-slate-300">
                  WhatsApp Sandbox
                </span>
              </div>
              <div className="flex max-h-[380px] flex-col gap-4 overflow-y-auto pr-2">
                {conversation.map((item) => (
                  <div
                    key={item.id}
                    className={`flex ${
                      item.role === "agent" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[80%] rounded-3xl px-4 py-3 text-sm leading-relaxed shadow-lg ${
                        item.role === "agent"
                          ? "rounded-tr-none bg-blue-600 text-white dark:bg-blue-500"
                          : "rounded-tl-none bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      }`}
                    >
                      <p>{item.content}</p>
                      {item.role === "agent" && item.intent && (
                        <div className="mt-3 flex items-center justify-between text-[10px] uppercase tracking-widest">
                          <span className="font-semibold opacity-80">Intent: {item.intent}</span>
                          {typeof item.confidence === "number" && (
                            <span className="opacity-80">
                              Confidence: {(item.confidence * 100).toFixed(0)}%
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-3">
                <input
                  placeholder="Type a customer message..."
                  className={`${inputClass} rounded-3xl`}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      handleSend();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => handleSend()}
                  className="rounded-3xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400"
                >
                  Send
                </button>
              </div>
            </div>
          </div>

          <div className="glass-panel space-y-5">
            <div className="space-y-2">
              <span className="badge">Response intelligence</span>
              <h2 className="section-title">Latest response breakdown</h2>
              <p className="section-description">
                Review the agent&apos;s reasoning before rolling to production.
              </p>
            </div>

            {lastResponse ? (
              <div className="space-y-4 rounded-2xl border border-slate-200/70 bg-white/80 p-5 text-sm leading-relaxed dark:border-slate-800/70 dark:bg-slate-950/60">
                <div className="flex items-center justify-between text-xs uppercase tracking-widest text-slate-500 dark:text-slate-300">
                  <span>Detected intent</span>
                  <span className="font-semibold text-blue-600 dark:text-blue-300">
                    {lastResponse.intent}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs uppercase tracking-widest text-slate-500 dark:text-slate-300">
                  <div className="rounded-xl bg-blue-500/10 px-3 py-2 font-semibold text-blue-700 dark:bg-blue-500/10 dark:text-blue-200">
                    Confidence {Math.round(lastResponse.confidence * 100)}%
                  </div>
                  <div className="rounded-xl bg-slate-200/60 px-3 py-2 font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-200">
                    Suggested actions {lastResponse.suggestedActions.length}
                  </div>
                </div>

                {lastResponse.match?.product && (
                  <div className="space-y-1 rounded-xl bg-emerald-50 px-3 py-3 text-xs text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-200">
                    <p className="font-semibold uppercase tracking-widest">Product signal</p>
                    <p>{lastResponse.match.product.name}</p>
                    <p className="text-emerald-600/80 dark:text-emerald-200/80">
                      {lastResponse.match.product.highlight}
                    </p>
                  </div>
                )}

                {lastResponse.match?.faq && (
                  <div className="space-y-1 rounded-xl bg-indigo-50 px-3 py-3 text-xs text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-200">
                    <p className="font-semibold uppercase tracking-widest">FAQ alignment</p>
                    <p>{lastResponse.match.faq.question}</p>
                  </div>
                )}

                {!!lastResponse.suggestedActions.length && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-300">
                      Suggested automations
                    </p>
                    <ul className="space-y-2">
                      {lastResponse.suggestedActions.map((action) => (
                        <li
                          key={action}
                          className="flex items-start gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <span className="mt-[2px] text-base text-blue-500">•</span>
                          <span>{action}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {!!lastResponse.notes.length && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-widest text-rose-500 dark:text-rose-300">
                      Optimization notes
                    </p>
                    <ul className="space-y-2">
                      {lastResponse.notes.map((note) => (
                        <li
                          key={note}
                          className="flex items-start gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-500/10 dark:text-rose-200"
                        >
                          <span className="mt-[2px] text-base">⚠️</span>
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200/80 bg-white/60 p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-300">
                Fire a prompt in the simulator to inspect how the agent reasons about the
                response.
              </div>
            )}
          </div>

          <div className="glass-panel space-y-4">
            <div className="space-y-2">
              <span className="badge">Launch checklist</span>
              <h2 className="section-title">Next deployment steps</h2>
              <p className="section-description">
                Everything you need to wire the agent to production channels.
              </p>
            </div>
            <ol className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <li className="rounded-2xl border border-slate-200/60 bg-white/80 px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
                1. Map WhatsApp number via Meta Cloud API or Twilio and paste the
                credentials into the environment vault.
              </li>
              <li className="rounded-2xl border border-slate-200/60 bg-white/80 px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
                2. Hook automations to your CRM or payment stack using the provided webhooks.
              </li>
              <li className="rounded-2xl border border-slate-200/60 bg-white/80 px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
                3. Run end-to-end tests in the WhatsApp sandbox, then deploy to Vercel Edge
                Functions for auto-scaling.
              </li>
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
