import "@fontsource/barlow-condensed/latin-800-italic.css";
import "@fontsource-variable/space-grotesk";
import { customer } from "@/lib/customer";
import { CustomerProvider } from "@/components/customer-links";
import type {Metadata} from 'next';import type{ReactNode}from'react';import './globals.css';import './store-theme.css';import './home.css';import './studio.css';import './customer-studio.css';
import '@fontsource-variable/inter/index.css';
import '@fontsource-variable/manrope/index.css';
import './premium.css';
import '@fontsource/barlow-condensed/latin-800.css';
import './store-display.css';
import {Header,Footer} from '@/components/layout';
export const metadata:Metadata={title:{default:'Quanta Computures | Build Your Dream PC',template:'%s | Quanta Computures'},description:'Shop PC hardware or configure your next build with Quanta Computures.'};
export default async function RootLayout({children}:{children:ReactNode}){const account=await customer().catch(() => null);return <html lang="en-IN"><body><CustomerProvider value={account ? account.wishlist?.items.map(item=>item.productId) ?? [] : null}><Header/><main>{children}</main><Footer/></CustomerProvider></body></html>}
export const dynamic = "force-dynamic";
