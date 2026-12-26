function goHome() {
  return new Response(null, { status: 303, headers: { Location: "/" } })
}

export { goHome as GET, goHome as POST }
