"use client"
import * as React from "react"
import {
  RainbowKitProvider,
  getDefaultWallets,
  getDefaultConfig,
  darkTheme,
} from "@rainbow-me/rainbowkit";

import {
  argentWallet,
  trustWallet,
  ledgerWallet,
} from "@rainbow-me/rainbowkit/wallets";

import {
  sepolia
} from "wagmi/chains";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";

//ES6的语法从目标对象当中拿出同名的变量，即wallets，里面存放了诸多流行的钱包类型如metamask等
const { wallets } = getDefaultWallets();

//创建一个wagmi的配置对象
//其中的ssr意为服务器端渲染
export const config = getDefaultConfig({
    appName: "F4nX1ng dapp",
    projectId: "f9dec976a01ab04274e17f42e9fb333c",
    wallets: [
        ...wallets,
        {
            groupName: "Other",
            wallets: [argentWallet, trustWallet, ledgerWallet],
        },
    ],
    chains: [
        sepolia
    ],
    ssr: true,
});

//创建一个与链上进行交互的客户端
export const queryClient = new QueryClient();

//定义并导出一个名为 Providers 的 React 组件。
//{ children }: 这是 React 中的一个特殊 prop。它代表了任何被包裹在 <Providers> 组件标签内的子组件。例如，在 _app.js 或 layout.js 中使用时，可能是这样：<Providers><MyApp /></Providers>，这里的 {children} 就代表 <MyApp />。
export function Providers({ children }){
    return (
        <WagmiProvider config={config}>
            <QueryClientProvider client={queryClient}>
                <RainbowKitProvider theme={darkTheme()}>{children}</RainbowKitProvider>
            </QueryClientProvider>
        </WagmiProvider>
    );
}