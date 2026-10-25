import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'EcoGround - Smart Dryer Dashboard',
  description: 'Pemantauan Pengeringan Ampas Kopi',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
