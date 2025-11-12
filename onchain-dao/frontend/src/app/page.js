'use client'

import {
  CryptoDevsDAOABI,
  CryptoDevsDAOAddress,
  CryptoDevsNFTABI,
  CryptoDevsNFTAddress,
} from "@/constants";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import Head from "next/head";
import { useEffect, useState } from "react";
import { formatEther } from "viem/utils";
import { useAccount, useBalance, useReadContract, useWriteContract } from "wagmi";
import { readContract, waitForTransaction, writeContract } from "wagmi/actions";
import styles from "./page.module.css";
import { Inter } from "next/font/google";
import { waitForTransactionReceipt } from "viem/actions";
import { config } from "./providers";


const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

export default function Home(){

  //检查钱包是否连接
  const {address, isConnected } = useAccount();

  //声明状态变量,用于标识组件是否正常挂载
  const [isMounted, setIsMounted] = useState(false);

  //再次声明状态变量用于标识交易状态
  const [loading, setLoading] = useState(false);

  const [fakeNftTokenId, setFakeNftTokenId] = useState("");
  const [proposals, setProposals] = useState([]);

  //一个状态变量用于控制tab键
  const [selectedTab, setSelectedTab] = useState("");

  //使用api进行链上通信

  const daoOwner = useReadContract({
    abi: CryptoDevsDAOABI,
    address: CryptoDevsDAOAddress,
    functionName: "owner",
  });

  const daoBalance = useBalance({
    address: CryptoDevsDAOAddress
  });

  //查询该自治组织的提案数量

  const numOfProposalsInDAO = useReadContract({
    abi: CryptoDevsDAOABI,
    address: CryptoDevsDAOAddress,
    functionName: "numProposals"
  });

  const nftBalanceOfUser = useReadContract({
    abi: CryptoDevsNFTABI,
    address: CryptoDevsNFTAddress,
    functionName: "balanceOf",
    args: [address]
  });

  async function createProposal() {
    //代表发起一笔交易，即合约函数调用
    setLoading(true);

    try{
      const tx = await writeContract(config, {
        abi: CryptoDevsDAOABI,
        address: CryptoDevsDAOAddress,
        functionName: "createProposal",
        args: [fakeNftTokenId],
      });

      await waitForTransactionReceipt(config, {hash: tx});
    }catch (error){
      console.error(error);
      window.alert(error);
    }

    //代表交易执行结束
    setLoading(false);
    
  }

  async function fetchProposalById(id){

    try{
      const proposal = await readContract(config, {
        address: CryptoDevsDAOAddress,
        abi: CryptoDevsDAOABI,
        functionName: "proposals",
        args: [id],
      })

      const [nftTokenId, deadline, yayVotes, nayVotes, executed] = proposal;

      const parsedProposal = {
        proposalId: id,
        nftTokenId: nftTokenId.toString(),
        deadline: new Date(parseInt(deadline.toString()) * 1000),
        yayVotes: yayVotes.toString(),
        nayVotes: nayVotes.toString(),
        executed: Boolean(executed),
      };

      return parsedProposal;

    } catch (error){
      console.error(error);
      window.alert(error);
    }
  }

  async function fetchAllProposals(){
    console.log("Number of proposals to fetch from contract:", numOfProposalsInDAO.data?.toString()); 

    try{
      const proposals = [];

      const numProposals = Number(numOfProposalsInDAO.data);

      for(let i = 0; i < numProposals; i++){
        const proposal = fetchProposalById(i);
        proposals.push(proposal);
      
      }

      const resolvedProposals = await Promise.all(proposals);

      console.log("Proposals resolved, setting state with:", resolvedProposals);

      setProposals(resolvedProposals);

      return resolvedProposals;
    }catch(error){
      console.error(error);
      window.alert(error);
    }
    
  }

  async function voteForProposal(proposalId, vote){
    setLoading(true);

    try{
      const tx = await writeContract(config, {
        address: CryptoDevsDAOAddress,
        abi: CryptoDevsDAOABI,
        functionName: "voteOnProposal",
        args: [proposalId, vote === "YAY" ? 0 : 1],
      });
      await waitForTransactionReceipt(config, {hash: tx});
    }catch(error){
      console.error(error);
      window.alert(error);
    }

    setLoading(false);
  }

  async function executeProposal(proposalId){
    setLoading(true);

    try{

      const tx = await writeContract(config, {
        address: CryptoDevsDAOAddress,
        abi: CryptoDevsDAOABI,
        functionName: "executeProposal",
        args: [proposalId],
      });

      await waitForTransactionReceipt(config, {hash: tx});

    }catch(error){
      console.error(error);
      window.alert(error);
    }
    setLoading(false);
  }

  async function withdrawEther(){
    setLoading(true);

    try{
      const tx = await writeContract(config, {
        address: CryptoDevsDAOAddress,
        abi: CryptoDevsDAOABI,
        functionName: "withdrawEther",
        args: [],
      });

      await waitForTransactionReceipt(config, {hash: tx});
    }catch(error){
      console.error(error);
      window.alert(error);
    }

    setLoading(false);
  }

    // 通过不同的tab选项渲染不同的tab
  function renderTabs() {
    if (selectedTab === "Create Proposal") {
      return renderCreateProposalTab();
    } else if (selectedTab === "View Proposals") {
      return renderViewProposalsTab();
    }
    return null;
  }

  function renderCreateProposalTab() {
    if (loading) {
      return (
        <div className={styles.description}>
          Loading... Waiting for transaction...
        </div>
      );
    } else if (nftBalanceOfUser.data === 0) {
      return (
        <div className={styles.description}>
          You do not own any CryptoDevs NFTs. <br />
          <b>You cannot create or vote on proposals</b>
        </div>
      );
    } else {
      return (
        <div className={styles.container}>
          <label>Fake NFT Token ID to Purchase: </label>
          <input
            placeholder="0"
            type="number"
            onChange={(e) => setFakeNftTokenId(e.target.value)}
          />
          <button className={styles.button2} onClick={createProposal}>
            Create
          </button>
        </div>
      );
    }
  }

  function renderViewProposalsTab() {
    if (loading) {
      return (
        <div className={styles.description}>
          Loading... Waiting for transaction...
        </div>
      );
    } else if (proposals.length === 0) {
      return (
        <div className={styles.description}>No proposals have been created</div>
      );
    } else {
      return (
        <div>
          {proposals.map((p, index) => (
            <div key={index} className={styles.card}>
              <p>Proposal ID: {p.proposalId}</p>
              <p>Fake NFT to Purchase: {p.nftTokenId}</p>
              <p>Deadline: {p.deadline.toLocaleString()}</p>
              <p>Yay Votes: {p.yayVotes}</p>
              <p>Nay Votes: {p.nayVotes}</p>
              <p>Executed?: {p.executed.toString()}</p>
              {p.deadline.getTime() > Date.now() && !p.executed ? (
                <div className={styles.flex}>
                  <button
                    className={styles.button2}
                    onClick={() => voteForProposal(p.proposalId, "YAY")}
                  >
                    Vote YAY
                  </button>
                  <button
                    className={styles.button2}
                    onClick={() => voteForProposal(p.proposalId, "NAY")}
                  >
                    Vote NAY
                  </button>
                </div>
              ) : p.deadline.getTime() < Date.now() && !p.executed ? (
                <div className={styles.flex}>
                  <button
                    className={styles.button2}
                    onClick={() => executeProposal(p.proposalId)}
                  >
                    Execute Proposal{" "}
                    {p.yayVotes > p.nayVotes ? "(YAY)" : "(NAY)"}
                  </button>
                </div>
              ) : (
                <div className={styles.description}>Proposal Executed</div>
              )}
            </div>
          ))}
        </div>
      );
    }
  }

    // Piece of code that runs everytime the value of `selectedTab` changes
  // Used to re-fetch all proposals in the DAO when user switches
  // to the 'View Proposals' tab

  //使用effect状态变量监控selectedTab的变化
  useEffect(() => {
    if (selectedTab === "View Proposals") {
      console.log("Tab changed to View Proposals, fetching proposals...");
      fetchAllProposals();
    }
  }, [selectedTab]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  if (!isConnected)
    return (
      <div>
        <ConnectButton />
      </div>
    );

  return (
    <div className={inter.className}>
      <Head>
        <title>CryptoDevs DAO</title>
        <meta name="description" content="CryptoDevs DAO" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className={styles.main}>
        <div>
          <h1 className={styles.title}>Welcome to Crypto Devs!</h1>
          <div className={styles.description}>Welcome to the DAO!</div>
          <div className={styles.description}>
            Your CryptoDevs NFT Balance: {nftBalanceOfUser.data?.toString()}
            <br />
            {daoBalance.data && (
              <>
                Treasury Balance:{" "}
                {formatEther(daoBalance.data.value).toString()} ETH
              </>
            )}
            <br />
            Total Number of Proposals: {numOfProposalsInDAO.data?.toString()}
          </div>
          <div className={styles.flex}>
            <button
              className={styles.button}
              onClick={() => setSelectedTab("Create Proposal")}
            >
              Create Proposal
            </button>
            <button
              className={styles.button}
              onClick={() => setSelectedTab("View Proposals")}
            >
              View Proposals
            </button>
          </div>
          {renderTabs()}
          {/* Display additional withdraw button if connected wallet is owner */}
          {address && address.toLowerCase() === daoOwner.data?.toLowerCase() ? (
            <div>
              {loading ? (
                <button className={styles.button}>Loading...</button>
              ) : (
                <button className={styles.button} onClick={withdrawEther}>
                  Withdraw DAO ETH
                </button>
              )}
            </div>
          ) : (
            ""
          )}
        </div>
        <div>
          <img className={styles.image} src="https://i.imgur.com/buNhbF7.png" />
        </div>
      </div>
    </div>
  );

}