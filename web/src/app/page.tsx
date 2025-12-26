import { AgentBuilder } from "@/components/AgentBuilder";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1200px] flex-col gap-10 px-6 pb-16 pt-12 md:px-10">
      <AgentBuilder />
    </main>
  );
}
