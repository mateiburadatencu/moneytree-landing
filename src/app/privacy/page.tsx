import Link from "next/link";

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <nav className="border-b border-zinc-800/50 bg-[#0a0a0a]/80 backdrop-blur-lg">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-emerald-400 text-xl">🌳</span>
            <span className="font-bold text-lg">MoneyTree</span>
          </Link>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <h1 className="text-3xl sm:text-4xl font-bold mb-2">Privacy Policy</h1>
        <p className="text-sm text-zinc-500 mb-12">Last updated: {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>

        <div className="space-y-10 text-zinc-400 leading-relaxed">
          <section>
            <h2 className="text-xl font-semibold text-white mb-3">1. Information We Collect</h2>
            <p>When you use MoneyTree, we may collect the following information:</p>
            <ul className="list-disc list-inside mt-3 space-y-2 text-sm">
              <li><strong className="text-zinc-300">Account information:</strong> Email address and password when you create an account.</li>
              <li><strong className="text-zinc-300">Payment information:</strong> Processed securely through Stripe. We never store your card details.</li>
              <li><strong className="text-zinc-300">Questionnaire responses:</strong> Your preferences (experience level, goals, target audience) used to tailor idea generation.</li>
              <li><strong className="text-zinc-300">Generated content:</strong> The business ideas generated for you are stored in your account for future access.</li>
              <li><strong className="text-zinc-300">Usage data:</strong> Basic analytics such as page views and feature usage to improve our service.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2. How We Use Your Information</h2>
            <p>We use your information to:</p>
            <ul className="list-disc list-inside mt-3 space-y-2 text-sm">
              <li>Generate personalized business ideas based on your preferences.</li>
              <li>Process payments and deliver your purchased content.</li>
              <li>Maintain your account and provide access to your saved ideas.</li>
              <li>Improve our AI models and service quality.</li>
              <li>Communicate important updates about our service.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">3. Third-Party Services</h2>
            <p>We use the following third-party services:</p>
            <ul className="list-disc list-inside mt-3 space-y-2 text-sm">
              <li><strong className="text-zinc-300">Stripe:</strong> For secure payment processing. Stripe&apos;s privacy policy applies to payment data.</li>
              <li><strong className="text-zinc-300">OpenAI:</strong> For AI-powered idea generation. Your questionnaire responses are sent to OpenAI to generate content.</li>
              <li><strong className="text-zinc-300">Supabase:</strong> For authentication and data storage.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">4. Data Security</h2>
            <p>
              We take reasonable measures to protect your personal information. All data is transmitted over HTTPS,
              passwords are hashed, and payment processing is handled by PCI-compliant Stripe. However, no method
              of transmission over the internet is 100% secure.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">5. Data Retention</h2>
            <p>
              Your account data and generated ideas are retained as long as your account is active. You may request
              deletion of your account and associated data by contacting us. Payment records may be retained as
              required by law.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">6. Your Rights</h2>
            <p>Depending on your jurisdiction, you may have the right to:</p>
            <ul className="list-disc list-inside mt-3 space-y-2 text-sm">
              <li>Access the personal data we hold about you.</li>
              <li>Request correction of inaccurate data.</li>
              <li>Request deletion of your data.</li>
              <li>Object to or restrict processing of your data.</li>
              <li>Data portability.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">7. Cookies</h2>
            <p>
              We use essential cookies for authentication and session management. We do not use tracking
              cookies or third-party advertising cookies.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">8. Changes to This Policy</h2>
            <p>
              We may update this privacy policy from time to time. We will notify you of any significant changes
              by posting the new policy on this page with an updated date.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">9. Contact</h2>
            <p>
              If you have any questions about this privacy policy, please contact us through our website.
            </p>
          </section>
        </div>

        <div className="mt-16 pt-8 border-t border-zinc-800">
          <Link href="/" className="text-sm text-emerald-400 hover:text-emerald-300 transition-colors">
            &larr; Back to MoneyTree
          </Link>
        </div>
      </main>
    </div>
  );
}
