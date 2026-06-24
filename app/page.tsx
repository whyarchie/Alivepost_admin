import { redirect } from "next/navigation"

export default function Home() {
  // The middleware decides between /login and /dashboard based on the auth cookie.
  redirect("/dashboard")
}
