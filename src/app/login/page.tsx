import { LoginForm } from "@/components/login-form";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;

  return <main className="login-page"><section className="login-story"><div className="brand light"><span className="brand-mark">M</span><span>ManageMate</span></div><div><span className="eyebrow">A calmer way to run your business</span><h1>Everything that matters.<br/><em>One beautiful place.</em></h1><p>Products, customers, suppliers, and orders—organized for the way you actually work.</p></div><div className="testimonial">“I finally spend my time creating, not fixing spreadsheets.”<small>— Independent studio owner</small></div></section><section className="login-panel"><LoginForm error={error}/></section></main>;
}
