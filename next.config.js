// /** @type {import('next').NextConfig} */
// const nextConfig = {
//     reactStrictMode: true,
    
//     // Important for WASM files
//     webpack: (config, { isServer }) => {
//       // Enable WebAssembly support
//       config.experiments = {
//         asyncWebAssembly: true,
//         layers: true,
//       };
  
//       // Fix for Node.js modules in the browser
//       if (!isServer) {
//         config.resolve.fallback = {
//           fs: false,
//           net: false,
//           tls: false,
//           crypto: false,
//         };
//       }
  
//       // Properly handle WASM files
//       config.module.rules.push({
//         test: /\.wasm$/,
//         type: 'webassembly/async',
//       });
  
//       return config;
//     },
  
//     // Disable ESLint during build if needed
//     eslint: {
//       ignoreDuringBuilds: true,
//     },
  
//     // Disable TypeScript errors during build if needed
//     typescript: {
//       ignoreBuildErrors: true,
//     },
  
//     // Configure headers for WASM
//     async headers() {
//       return [
//         {
//           source: '/:path*',
//           headers: [
//             {
//               key: 'Cross-Origin-Opener-Policy',
//               value: 'same-origin',
//             },
//             {
//               key: 'Cross-Origin-Embedder-Policy',
//               value: 'require-corp',
//             },
//           ],
//         },
//       ];
//     },
  
//     // Configure output for static deployment if needed
//     output: 'standalone',
//   };
  
//   module.exports = nextConfig;
/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    optimizeFonts: false,
    
    webpack: (config, { isServer }) => {
      config.experiments = { asyncWebAssembly: true, layers: true,  };
      config.module.rules.push({
        test: /\.wasm$/,
        type: 'webassembly/async',
      });
      if (!isServer) config.resolve.fallback = { fs: false, path: false };
      return config;
    },
    
    eslint: { ignoreDuringBuilds: true },
    typescript: { ignoreBuildErrors: true },
  };
  
  module.exports = nextConfig;