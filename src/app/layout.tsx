// import type { Metadata } from 'next';
// import { Inter } from 'next/font/google';
// import './globals.css';
// import { AppProvider } from '../context/AppContext';

// const inter = Inter({ subsets: ['latin'] });

// export const metadata: Metadata = {
//   title: 'Nockchain Multisig Builder',
//   description: 'Build and manage multisig transactions on Nockchain',
// };

// export default function RootLayout({
//   children,
// }: Readonly<{
//   children: React.ReactNode;
// }>) {
//   return (
//     <html lang="en" className="dark">
//       <body className={`${inter.className} bg-gray-50 dark:bg-gray-900`}>
//         <AppProvider>
//           {children}
//         </AppProvider>
//       </body>
//     </html>
//   );
// }

// src/app/layout.tsx
import type { Metadata } from 'next';
import './globals.css';
import { AppProvider } from '../context/AppContext'; // Use proper alias

export const metadata: Metadata = {
  title: 'Nockchain Multisig Builder',
  description: 'Build and manage multisig transactions on Nockchain',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-gray-50 dark:bg-gray-900">
        <AppProvider>
          {children}
        </AppProvider>
      </body>
    </html>
  );
}