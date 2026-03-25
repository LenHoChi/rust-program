// use anchor_lang::prelude::*;

// declare_id!("F6Ybhhta2mR5sAuFqZKpPDPrRRemfhcazemW64yvL7pQ");

// #[program]
// pub mod hello_anchor {
//     use super::*;

//     pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
//         msg!("Greetings from: {:?}", ctx.program_id);
//         Ok(())
//     }
// }

// #[derive(Accounts)]
// pub struct Initialize {}
use anchor_lang::prelude::*;

declare_id!("F6Ybhhta2mR5sAuFqZKpPDPrRRemfhcazemW64yvL7pQ");

#[program]
pub mod hello_anchor {
    use super::*;

    pub fn set_value(ctx: Context<SetValue>, value: u64) -> Result<()> {
        let account = &mut ctx.accounts.my_account;
        account.balance = value;
        Ok(())
    }

    // init account
    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        let account = &mut ctx.accounts.my_account;
        account.balance = 0;
        account.owner = ctx.accounts.user.key();
        Ok(())
    }

    // deposit
    pub fn deposit(ctx: Context<Update>, amount: u64) -> Result<()> {
        let account = &mut ctx.accounts.my_account;
        account.balance += amount;
        Ok(())
    }

    // withdraw
    pub fn withdraw(ctx: Context<Update>, amount: u64) -> Result<()> {
        let account = &mut ctx.accounts.my_account; // account pass from input

        // check if owner of account from input is the same with ctx user
        require!(
            account.owner == ctx.accounts.user.key(), // set in initialize
            ErrorCode::Unanthorized
        );
        // if client use another account, account.owner will be difference or empty >< not same account at init

        require!(account.balance >= amount, ErrorCode::InsufficientFunds);

        account.balance -= amount;
        Ok(())
    }
}

// #[account]
// pub struct MyAccount {
//     pub value: u64,
// }

#[account]
pub struct MyAccount {
    pub balance: u64,
    pub owner: Pubkey,
}

#[derive(Accounts)]
pub struct SetValue<'info> {
    #[account(init, payer = user, space = 8 + 8 + 32)]
    pub my_account: Account<'info, MyAccount>,

    #[account(mut)]
    pub user: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    // #[account(init, payer = user, space = 8 + 8)]
    #[account(
    init,
    payer = user,
    seeds = [b"account", user.key().as_ref()],
    bump,
    space = 8 + 32 + 8
    )]
    pub my_account: Account<'info, MyAccount>,

    #[account(mut)]
    pub user: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Update<'info> {
    #[account(mut)]
    pub my_account: Account<'info, MyAccount>,

     #[account(mut)]
    pub user: Signer<'info>,
}

#[error_code]
pub enum ErrorCode {
    #[msg("Not enough balance")]
    InsufficientFunds,

    #[msg("Unanthorized")]
    Unanthorized,
}