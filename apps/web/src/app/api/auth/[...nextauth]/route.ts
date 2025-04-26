import NextAuth from "next-auth";
import { authOptions } from "~/lib/auth";

// Export the NextAuth handler with our Auth0 configuration
const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
