import Header from "@/components/Header";
import VotingClient from "@/components/VotingClient";

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-4 pb-20">
      <Header subtitle="اختر الورشة التي أعجبتك أكثر وصوّت لها — صوت واحد لكل زائر" />
      <VotingClient />
    </main>
  );
}
