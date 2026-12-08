import { cache } from "react"
import { notFound } from "next/navigation"
import Client from "./client"
import { doc, getDoc } from "firebase/firestore"
import { db } from "@/config/firebase"

const fetchSinglePost = cache(async (id) => {
  const docSnap = await getDoc(doc(db, "cases", id))

  if (!docSnap.exists()) return null

  const data = docSnap.data()
  const { createdAt, updatedAt, ...rest } = data

  return {
    id,
    ...rest,
    createdAt: createdAt?.toDate ? createdAt.toDate().toISOString() : null,
    updatedAt: updatedAt?.toDate ? updatedAt.toDate().toISOString() : null,
  }
})

export async function generateMetadata({ params }) {
  const { id } = await params
  const post = await fetchSinglePost(id)

  if (!post) return { title: "Case not found" }

  const description = String(post.description || "")
    .replace(/\s+/g, " ")
    .slice(0, 160)

  return {
    title: post.title,
    description,
    openGraph: {
      title: post.title,
      description,
      siteName: "CaseVault",
      type: "article",
    },
    twitter: { card: "summary_large_image" },
  }
}

const Page = async ({ params }) => {
  const { id } = await params
  const post = await fetchSinglePost(id)

  if (!post) notFound()

  return <Client post={post} id={id} />
}

export default Page