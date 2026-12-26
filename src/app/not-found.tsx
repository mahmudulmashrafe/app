import { ROOT } from "@/lib/hosts";
export default function NotFound() {
  return <main className="lone"><h1>There is nothing at this address</h1><p>Check the spelling, or look through the full list.</p><a className="btn" href={`https://${ROOT}/apps`}>See all apps</a></main>;
}
