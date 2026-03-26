// import * as anchor from "@coral-xyz/anchor";
// import { Program } from "@coral-xyz/anchor";
// import { HelloAnchor } from "../target/types/hello_anchor";

// describe("hello-anchor", () => {
//   // Configure the client to use the local cluster.
//   anchor.setProvider(anchor.AnchorProvider.env());

//   const program = anchor.workspace.helloAnchor as Program<HelloAnchor>;

//   it("Is initialized!", async () => {
//     // Add your test here.
//     const tx = await program.methods.initialize().rpc();
//     console.log("Your transaction signature", tx);
//   });
// });
import * as anchor from "@coral-xyz/anchor";
import { expect } from "chai";
import { Program } from "@coral-xyz/anchor";
import { HelloAnchor } from "../target/types/hello_anchor";

describe("hello-anchor", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.HelloAnchor as Program<HelloAnchor>; // find program already deploy

  it("Set value!", async () => {
    const account = anchor.web3.Keypair.generate();

    await program.methods
      .setValue(new anchor.BN(10)) // call set_value in rust, only need set value param- no need ctx
      .accounts({
        myAccount: account.publicKey, // newly created account to store MyAccount data
        user: provider.wallet.publicKey, // current wallet, payer and signer
      })
      .signers([account])
      .rpc();

    const data = await program.account.myAccount.fetch(account.publicKey);
    console.log("Value:", data.balance.toString());
  });

  it("Deposit & Withdraw", async () => {
    // const account = anchor.web3.Keypair.generate();
    const [myAccount] = anchor.web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from("account"),
        provider.wallet.publicKey.toBuffer(),
      ],
      program.programId
    ); // calculate from user(wallet) và program id, and plus with seed "account".
    // calculate done, go into init() -> this is create accout

    // init
    await program.methods.initialize()
      .accounts({
        // myAccount: account.publicKey,
        // myAccount, // can pass this param or not, if not pass, this can auto find
        user: provider.wallet.publicKey,
      })
      // .signers([account])
      .rpc();

    // deposit 100
    await program.methods.deposit(new anchor.BN(100))
      .accounts({
        // myAccount: account.publicKey,
        myAccount,
      })
      .rpc();

    // let data = await program.account.myAccount.fetch(account.publicKey);
    let data = await program.account.myAccount.fetch(myAccount);
    console.log("After deposit:", data.balance.toString());

    // withdraw 50
    await program.methods.withdraw(new anchor.BN(50))
      .accounts({
        // myAccount: account.publicKey,
        myAccount,
      })
      .rpc();

    // data = await program.account.myAccount.fetch(account.publicKey);
    data = await program.account.myAccount.fetch(myAccount);
    console.log("After withdraw:", data.balance.toString());
  });

  it("Throws unauthorized error on invalid withdraw", async () => {
    const [myAccount] = anchor.web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from("account"),
        provider.wallet.publicKey.toBuffer(),
      ],
      program.programId
    );

    const attacker = anchor.web3.Keypair.generate();
    const accountInfo = await provider.connection.getAccountInfo(myAccount);

    if (!accountInfo) {
      await program.methods
        .initialize()
        .accounts({
          user: provider.wallet.publicKey,
        })
        .rpc();
    }

    const signature = await provider.connection.requestAirdrop(
      attacker.publicKey,
      anchor.web3.LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(signature, "confirmed");

    try {
      await program.methods
        .withdraw(new anchor.BN(1))
        .accounts({
          myAccount,
          user: attacker.publicKey,
        })
        .signers([attacker])
        .rpc();

      expect.fail("withdraw should throw Unanthorized");
    } catch (error) {
      const anchorError = error as anchor.AnchorError;
      expect(anchorError.error.errorCode.code).to.equal("Unanthorized");
    }
  });
});

/*

follow flow:
Test create new account
Call instruction setValue(10)
Rust tạo my_account
Rust note:
account.value = 10
Test fetch again this account
print 10
*/
