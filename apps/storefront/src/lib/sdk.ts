import Medusa from "@medusajs/js-sdk"

const backendUrl = import.meta.env.VITE_MEDUSA_BACKEND_URL?.trim()
const publishableKey = import.meta.env.VITE_MEDUSA_PUBLISHABLE_KEY?.trim()

export const backendConfigured = Boolean(backendUrl)
export const storefrontConfigured = Boolean(backendUrl && publishableKey)

export const sdk = new Medusa({
  baseUrl: backendUrl || "http://localhost:9000",
  publishableKey: publishableKey || undefined,
  debug: import.meta.env.DEV,
  auth: {
    type: "jwt",
  },
})
