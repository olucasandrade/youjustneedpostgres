import { comparisons } from "./comparisons";
import { scenarios } from "./data/scenarios";
import { Hero } from "./components/Hero/Hero";
import { CrimeScene } from "./components/CrimeScene/CrimeScene";
import { Manifesto } from "./components/Manifesto/Manifesto";
import { Simulator } from "./components/Simulator/Simulator";
import { ReplaceYourStack } from "./components/ReplaceYourStack/ReplaceYourStack";
import { HonestExceptions } from "./components/HonestExceptions/HonestExceptions";
import { ExtensionsShelf } from "./components/ExtensionsShelf/ExtensionsShelf";
import { GitHubStars } from "./components/GitHubStars/GitHubStars";
import { Closer } from "./components/Closer/Closer";

export default function App({ path = "/" }: { path?: string }) {
  const comparison = comparisons.find((entry) => entry.path === path);
  const scenario = scenarios.find((entry) => entry.id === comparison?.scenario);
  if (comparison && scenario) {
    return (
      <main className="grain-overlay bg-dark min-h-screen overflow-x-hidden">
        <article className="mx-auto max-w-4xl px-6 pt-12">
          <a className="text-electric underline" href="/">You Just Need Postgres</a>
          <h1 className="font-display mt-6 text-4xl sm:text-6xl text-text-bright">{comparison.title}</h1>
          <p className="mt-4 text-text-dim">{scenario.comment}</p>
          <p className="mt-4"><a className="text-electric underline" href={comparison.source}>Read the source documentation</a></p>
        </article>
        <ReplaceYourStack initialScenario={scenario} />
        <nav aria-label="Other comparisons" className="mx-auto max-w-4xl px-6 text-electric flex flex-wrap gap-4">
          {comparisons.filter((entry) => entry !== comparison).map((entry) => (
            <a key={entry.path} className="underline" href={entry.path}>{entry.title}</a>
          ))}
        </nav>
        <GitHubStars />
      </main>
    );
  }
  return (
    <main className="grain-overlay bg-dark min-h-screen overflow-x-hidden">
      <Hero />
      <div className="w-full max-w-5xl mx-auto px-2">
        <hr className="border-dark-border/50" />
      </div>
      <div className="hidden md:block"><CrimeScene /></div>
      <Manifesto />
      <Simulator />
      <ReplaceYourStack />
      <HonestExceptions />
      <ExtensionsShelf />
      <GitHubStars />
      <Closer />
    </main>
  );
}
