pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";

interface IFakeNFTMarketplace {
    function getPrice() external view returns (uint256);

    function available(uint256 _tokenId) external view returns (bool);

    function purchase(uint256 _tokenId) external payable;
}

interface ICryptoDevsNFT {
    function balanceOf(address owner) external view returns (uint256);

    //获取一个代币拥有者的代币列表中某一个索引的TokenId
    function tokenOfOwnerByIndex(
        address owner,
        uint256 index
    ) external view returns (uint256);
}

//建一个去中心化的自治组织

//为此，我们需要建立如下逻辑
//1.在该合约当中存储提案
//2.支持代币所有者创建一个提案
//3.支持代币持有者向某一个提案投票
//4.允许代币持有者执行这个提案
contract CryptoDevsDAO is Ownable {
    //提案结构体
    struct Proposal {
        uint256 nftTokenId;
        uint256 deadline;
        uint256 yayVotes;
        uint256 nayVotes;
        bool executed;
        // voters - a mapping of CryptoDevsNFT tokenIDs to booleans
        //indicating whether that NFT has already been used to cast a vote or not
        mapping(uint256 => bool) voters;
    }

    //投票枚举类
    enum Vote {
        YAY, //YAY = 0
        NAY //NAY = 1
    }

    //存储的是索引及对应的提案信息
    mapping(uint256 => Proposal) public proposals;

    //提案总数量
    uint256 public numProposals;

    IFakeNFTMarketplace fakeNFTMarketplace;
    ICryptoDevsNFT cryptoDevsNFT;

    constructor(
        address _nftMarketplace,
        address _cryptoDevsNFT
    ) payable Ownable(msg.sender) {
        fakeNFTMarketplace = IFakeNFTMarketplace(_nftMarketplace);
        cryptoDevsNFT = ICryptoDevsNFT(_cryptoDevsNFT);
    }

    modifier nftHolderOnly() {
        require(cryptoDevsNFT.balanceOf(msg.sender) > 0, "NOT A NFT HOLDER");
        _;
    }

    modifier activeProposalOnly(uint256 proposalIndex) {
        require(
            proposals[proposalIndex].deadline > block.timestamp,
            "DEADLINE_EXCEEDED"
        );
        _;
    }

    modifier inactiveProposalOnly(uint256 proposalIndex) {
        require(
            proposals[proposalIndex].deadline <= block.timestamp,
            "DEADLINE_NOT_EXCEEDED"
        );

        require(
            proposals[proposalIndex].executed == false,
            "PROPOSAL_ALREADY_EXECUTED"
        );
        _;
    }

    //创建提案函数
    function createProposal(
        uint256 _tokenId
    ) external nftHolderOnly returns (uint256) {
        require(fakeNFTMarketplace.available(_tokenId), "NFT NOT FOR SALE");
        Proposal storage proposal = proposals[numProposals];

        proposal.nftTokenId = _tokenId;
        proposal.deadline = block.timestamp + 5 minutes;

        //永远指向下一个空的提案
        numProposals++;

        //提案创建成功就返回当前提案的序列号
        return numProposals - 1;
    }

    function voteOnProposal(
        uint256 proposalIndex,
        Vote vote
    ) external nftHolderOnly activeProposalOnly(proposalIndex) {
        Proposal storage proposal = proposals[proposalIndex];
        uint256 voterNFTBalance = cryptoDevsNFT.balanceOf(msg.sender);
        uint256 numVotes = 0;

        for (uint256 i = 0; i < voterNFTBalance; i++) {
            uint256 tokenId = cryptoDevsNFT.tokenOfOwnerByIndex(msg.sender, i);

            if (proposal.voters[tokenId] == false) {
                numVotes++;
                proposal.voters[tokenId] = true;
            }
        }

        require(numVotes > 0, "ALREADY VOTED");

        if (vote == Vote.YAY) {
            proposal.yayVotes += numVotes;
        } else {
            proposal.nayVotes += numVotes;
        }
    }

    function executeProposal(
        uint256 proposalIndex
    ) external nftHolderOnly inactiveProposalOnly(proposalIndex) {
        Proposal storage proposal = proposals[proposalIndex];

        if (proposal.yayVotes > proposal.nayVotes) {
            uint256 nftPrice = fakeNFTMarketplace.getPrice();
            require(address(this).balance >= nftPrice, "NOT_ENOUGH_ETH");

            fakeNFTMarketplace.purchase{value: nftPrice}(proposal.nftTokenId);
        }

        proposal.executed = true;
    }

    function withdrawEther() external onlyOwner {
        uint256 amount = address(this).balance;
        require(amount > 0, "Nothing to withdraw");

        (bool sent, ) = payable(owner()).call{value: amount}("");

        require(sent, "Fail to withdraw");
    }

    receive() external payable {}

    fallback() external payable {}
}
