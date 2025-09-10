import { ethers } from "ethers";
import { Component, createSignal, Show, createEffect } from "solid-js";
import { factoryAbi, mainModuleAbi } from "@0xsequence/abi";
import { AccountView } from "./Account";
import { ConfigView, mayBeImageHash } from "./ImageHash";
import { commons, v2 } from "@0xsequence/core";
import { V2SignatureView } from "./V2Signature";
import { decodeInputAddress } from "../utils";
import { CallDataView } from "./CallDataV3";
import { ConnectedChain, OnboardAPI, WalletState } from "@web3-onboard/solid";
import { NETWORKS } from "../stores/NetworksStore";
import { LinearProgress } from "@suid/material";
import { TRACKER_V3, TRACKER } from "../stores/TrackerStore";
import { Constants, Payload, Signature } from "@0xsequence/wallet-primitives";
import { AbiFunction, Bytes, Hex } from "ox";

export const InputView: Component<{
  input?: string;
  optional?: boolean;
  wallet: WalletState | null;
  onboard: OnboardAPI;
  getChain: (walletLabel: string) => ConnectedChain | null;
}> = (props) => {
  const [address, setAddress] = createSignal<string | undefined>();
  const [config, setConfig] = createSignal<commons.config.Config | undefined>();
  const [v2Signature, setV2Signature] = createSignal<
    | v2.signature.UnrecoveredSignature
    | v2.signature.UnrecoveredChainedSignature
    | undefined
  >();
  const [V3Signature, setV3Signature] = createSignal<
     {
    nodes: Signature.RawTopology[];
    leftover: Bytes.Bytes;
}
    | undefined
  >();
  const [tx, setTx] = createSignal<ethers.TransactionDescription | undefined>();
  const [chain, setChain] = createSignal<number | undefined>();
  const [calldata, setCalldata] = createSignal<string | undefined>();
  const [walletAddress, setWalletAddress] = createSignal<string | undefined>();
  const [loading, setLoading] = createSignal(false);

  const executeFunction = AbiFunction.from(Constants.EXECUTE)

  const deployFunction = AbiFunction.from(Constants.DEPLOY)

  createEffect(async () => {
    setLoading(true);
    setTx(undefined);
    setCalldata(undefined);
    setChain(undefined);
    setWalletAddress(undefined);
    setAddress(undefined);
    setConfig(undefined);
    setV2Signature(undefined);

    let input: string = props.input ?? "";

    if (
      ethers.isAddress(input as string) ||
      ethers.isAddress(input.split("#")[0] as string)
    ) {
      setAddress(input);
      return;
    }

    try {
      setV2Signature(v2.signature.SignatureCoder.decode(input));
      return;
    } catch {}

    try {
      setV3Signature(Signature.parseBranch(Bytes.fromHex(input as `0x${string}`)));
      return;
    } catch {}

    if (mayBeImageHash(input)) {
      try {
        let config = await TRACKER.configOfImageHash({ imageHash: input });
        setConfig(config);
        return;
      } catch {
        try {
          const configV3 = await TRACKER_V3.getConfiguration(
            input as `0x${string}`
          );
          setConfig({ ...configV3, version: 3 });
        } catch {}
      }
    }

    setLoading(false);
  });

  const askForSomething = () =>
    !props.optional && (props.input === "" || !props.input);

  return (
    <>
      <Show when={address()} keyed>
        {(address) => (
          <AccountView
            getChain={props.getChain}
            onboard={props.onboard}
            wallet={props.wallet}
            address={decodeInputAddress(address).address}
          />
        )}
      </Show>
      <Show when={config()} keyed>
        {(config) => <ConfigView config={config} />}
      </Show>
      <Show when={tx()} keyed>
        {(tx) => (
          <>
            <h2>Calldata</h2>
            <CallDataView
              tx={tx}
              chain={chain()}
              walletAddress={walletAddress()}
              calldata={calldata()}
            />
          </>
        )}
      </Show>
      <Show when={v2Signature()} keyed>
        {(sig) => (
          <>
            <h2>Signature</h2>
            <V2SignatureView suffixSig={false} signature={sig} />
          </>
        )}
      </Show>
      <Show when={askForSomething()}>
        <div>You need to enter something</div>
      </Show>
      <Show
        when={
          !address() &&
          !askForSomething() &&
          !config() &&
          !v2Signature() &&
          !tx() &&
          !loading()
        }
      >
        <div>What is this?</div>
      </Show>
      <Show
        when={
          !address() &&
          !askForSomething() &&
          !config() &&
          !v2Signature() &&
          !tx() &&
          loading()
        }
      >
        <LinearProgress />
      </Show>
    </>
  );
};
