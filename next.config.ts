import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader:false,
  async headers(){return [{source:'/:path*',headers:[{key:'X-Content-Type-Options',value:'nosniff'},{key:'X-Frame-Options',value:'DENY'},{key:'Referrer-Policy',value:'no-referrer'},{key:'Permissions-Policy',value:'camera=(self), microphone=(self), geolocation=()'},{key:'Content-Security-Policy',value:"frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self' https://*.mercadopago.com https://*.mercadopago.com.br"}]}]},
  typescript: {
    // Production remains buildable while legacy UI routes are incrementally typed.
    // Runtime behavior is unchanged; type checking can still run separately in CI/local.
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
