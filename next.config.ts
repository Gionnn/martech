import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
	// Allow picsum.photos images in next/image and regular <img> tags
	images: {
		remotePatterns: [{ protocol: 'https', hostname: 'picsum.photos' }],
	},

	// Acknowledge Turbopack (Next.js 16 default) alongside the webpack fallbacks below
	turbopack: {},

	// TF.js uses Node.js built-ins that aren't available in the browser bundle.
	// Marking them false provides empty shims instead of errors.
	webpack: (config, { isServer }) => {
		if (!isServer) {
			config.resolve.fallback = {
				...config.resolve.fallback,
				fs: false,
				path: false,
				crypto: false,
				os: false,
				stream: false,
				util: false,
				buffer: false,
				events: false,
			};
		}
		return config;
	},
};

export default nextConfig;
