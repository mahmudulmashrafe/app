"use client";
export default function Failed({ reset }: { reset: () => void }) {
  return <main className="lone"><h1>This page didn’t load</h1><p>GitHub, where the apps are stored, didn’t answer. Try again in a minute.</p><button className="btn" onClick={reset}>Try again</button></main>;
}
