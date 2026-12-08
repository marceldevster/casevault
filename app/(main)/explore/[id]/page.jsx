import Client from "./client"
import { doc, getDoc } from "firebase/firestore"
import { db } from "@/config/firebase"


const fetchSinglePost = async (id) => {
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
}

const Page = async ({ params }) => {
  const { id } = await params
  const post = await fetchSinglePost(id)

  if (!post) {
    return <p className="text-center mt-20 min-h-dvh">Post not found.</p>
  }

  return <Client post={post} id={id} />
}

export default Page