import { Component, For, Show, useContext } from "solid-js";
import { Box, Button, Card, CardActions, CardContent, Divider, Grid, LinearProgress, List, ListItem, Skeleton, Typography } from "@suid/material"
import { AccountStatusStore, AccountStatusStoreV3 } from "../stores/AccountStatusStore";
import { NetworkConfig } from '@0xsequence/network'
import { Flag } from "./commons/Flag";
import { HIGHEST_VERSION } from "../stores/ContextStore";
import { decodeInputAddress, encodeInputAddress, toUpperFirst } from "../utils";

import ArrowDownward from "@suid/icons-material/ArrowDownward";
import Circle from "@suid/icons-material/Circle";
import { ImageHashFlag } from "./commons/ImageHashFlag";
import { SideContext, inputFor, setInput2, setInputFor } from "../stores/InputStore";
import { tracker } from "@0xsequence/sessions";
import RotateLeftIcon from '@suid/icons-material/RotateLeft';
import { commons } from "@0xsequence/core"
import { sendTransaction, switchChain } from '@web3-onboard/wagmi'
import { ConnectedChain, OnboardAPI, WalletState } from "@web3-onboard/solid";
import { accountFor } from "../stores/Sequence";
import { Wallet } from "@0xsequence/wallet-core";
import { Hex } from 'ox'
import { Signature as SequenceSignature } from "@0xsequence/wallet-primitives";


export const NetworksView: Component<{ wallet: WalletState | null ,store: AccountStatusStoreV3, onboard: OnboardAPI, getChain: (walletLabel: string) => ConnectedChain | null }> = (props) => {
  const sideContext = useContext(SideContext)

  const selected = () => {
    const decoded = decodeInputAddress(inputFor(sideContext)())
    return props.store.networks.find((n) => n.chainId.toString() === decoded?.selected)
  }

  const setSelected = (n?: NetworkConfig) => {
    // Strip the chainId from the input, and add the new one
    const decoded = decodeInputAddress(inputFor(sideContext)())
    const encoded = encodeInputAddress(decoded?.address, n?.chainId?.toString())
    setInputFor(sideContext)(encoded)
  }

  return <Box sx={{ flexGrow: 1 }}>
     <Grid container spacing={2}>
      <For each={props.store.networks}>{(n) =>
        <Grid item xs={6} md={3}>
          <NetworkCardView
            getChain={props.getChain}
            wallet={props.wallet}
            onboard={props.onboard}
            selected={selected()?.chainId === n.chainId}
            onExpand={() => setSelected(n)}
            onClose={() => setSelected(undefined)}
            network={n} store={props.store}
            />
        </Grid>
      }</For>
    </Grid>
    <Show when={selected()} fallback={<></>} keyed>
      {(n) => <NetworkView network={n} store={props.store} />}
    </Show>
  </Box>
}

export const NetworkCardView: Component<{ wallet: WalletState | null ,network: NetworkConfig, store: AccountStatusStoreV3, selected: boolean, onExpand: () => void, onClose: () => void, onboard: OnboardAPI, getChain: (walletLabel: string) => ConnectedChain | null }> = (props) => {
  const handleDeploy = async () => {
    const wagmiConfig = props.onboard.state.get().wagmiConfig
    if (props.wallet && wagmiConfig) {
      const { wagmiConnector } = props.wallet
      if (props.network.chainId !== Number(props.getChain(props.wallet.label)?.id)) {
        await switchChain(wagmiConfig, { connector: wagmiConnector, chainId: props.network.chainId })
        return
      }
      const account = new Wallet(props.store.address as `0x${string}`)
      const status = props.store.status(props.network.chainId)
      if (status) {
        const decorated = await account.buildDeployTransaction()
        await sendTransaction(wagmiConfig, {
          chainId: props.network.chainId,
          to: decorated.to,
          data: decorated.data,
        })
      }
    }
  }
  
  return <Card>
    <CardContent sx={{ textAlign: 'left' }}>
      <Typography sx={{ fontSize: 14 }} color="text.secondary" gutterBottom>
        Network
      </Typography>
      <Typography variant="h5" component="div">
        {toUpperFirst(props.network.name)}
      </Typography>
      <Show when={props.store.status(props.network.chainId)} fallback={<>
        <Skeleton variant="text" sx={{ fontSize: '1rem' }} />
        <Skeleton variant="rectangular" height={120} />
      </>} keyed>
        {(status) => <>
          <Typography sx={{ fontSize: 14 }} color="text.secondary" gutterBottom>
            Image Hash
          </Typography>
          <Typography variant="body2" noWrap>
            {status.onChainImageHash}
          </Typography>
          <Typography sx={{ fontSize: 14 }} color="text.secondary" gutterBottom>
            Version
          </Typography>
          <Typography variant="body2">
            3
          </Typography>
          <Typography sx={{ fontSize: 14 }} color="text.secondary" gutterBottom>
            Deployed
          </Typography>
          <Typography variant="body2">
            {status.isDeployed ? 'Yes' : 'No'}
          </Typography>
          <Button disabled={status.isDeployed} onClick={handleDeploy} size="small">Deploy</Button>
        </>}
      </Show>
    </CardContent>
    <CardActions>
      <Show when={props.selected}>
        <Button size="small" onClick={() => props.onClose()}>Close</Button>
      </Show>
      <Show when={!props.selected}>
        <Button size="small" onClick={() => props.onExpand()}>Select</Button>
      </Show>
    </CardActions>
  </Card>
}

export const NetworkView: Component<{ store: AccountStatusStoreV3, network: NetworkConfig }> = (props) => {
  const willSkip = (presigned: { imageHash: Hex.Hex; signature: SequenceSignature.RawSignature }) => {
    const shortPath = props.store.status(props.network.chainId)
    if (!shortPath) return false
    return shortPath?.pendingUpdates.find((l) => l.imageHash === presigned.imageHash) === undefined
  }

  const skipSignature = (presigned: { imageHash: Hex.Hex; signature: SequenceSignature.RawSignature }) => {
    const shortPath = props.store.status(props.network.chainId)
    if (!shortPath) return
    const sig = shortPath?.pendingUpdates.find((l) => l.imageHash === presigned.imageHash)?.signature
    if (sig === presigned.signature) return
    return sig
  }

  return <Box sx={{ flexGrow: 1 }}>
    <Show when={props.store.loading(props.network.chainId)}>
      <LinearProgress />
    </Show>
    <Show when={props.store.error(props.network.chainId)} keyed>
      {(error) => <Typography variant="h5" component="div">
        {error.message}
      </Typography>}
    </Show>
    <Show when={props.store.status(props.network.chainId)} keyed>
      {(status) => <>
        <h3>{toUpperFirst(props.network.name)} details</h3>
        <Grid container spacing={2}>
          <ImageHashFlag grid label="Image Hash (final)" value={status.imageHash} />
          <ImageHashFlag grid label="Image Hash (onchain)" value={status.onChainImageHash} />
          <Flag grid label="Version" value={"3"} status={3 === HIGHEST_VERSION ? 'green' : 'yellow'} />
          <Flag grid label="Version (onchain)" value={"3"} status={3 === HIGHEST_VERSION ? 'green' : 'yellow'} />
          <Flag grid label="Deployed" value={status.isDeployed ? 'Yes' : 'No'} status={status.isDeployed ? 'green' : 'red'} />
          <Flag grid label="Checkpoint (lazy)" value={status.configuration.checkpoint.toString()} />
        </Grid>

        {/* Display chain of presigned configurations */}
        <h3>{toUpperFirst(props.network.name)} presigned configurations</h3>
        <List>
          <ListItem disableGutters>
            <Box sx={{ display: 'flex', alignItems: 'center', marginBottom: 2 }}>
              <Circle fontSize="large" style={{ color: 'blue '}} />
              <Box sx={{ marginLeft: 2 }}>
                <Typography sx={{ fontSize: 14 }} color="text.secondary" gutterBottom>
                  {status.pendingUpdates.length === 0 ? 'Initial Image hash' : 'Image hash'}
                </Typography>
                <Typography variant="code" noWrap>
                  {status.onChainImageHash}
                </Typography>
                <Typography variant="code" ml='0.5rem'>
                  <a href="#" onClick={() => setInput2(status.onChainImageHash)}>{"[->]"}</a>
                </Typography>
              </Box>
            </Box>
          </ListItem>
          <Divider/>
          <For each={status.pendingUpdates}>{(c, i) =>
            <>
              <ListItem disableGutters>
                <Box sx={{ display: 'flex', alignItems: 'center', marginBottom: 2 }}>
                  <Show when={i() !== status.pendingUpdates.length - 1} fallback={<>
                    <Circle fontSize="large" style={{ color: 'green '}} />
                  </>}>
                    <Show when={!willSkip(c)} fallback={
                      <RotateLeftIcon style={{ rotate: '220deg', color: 'gray' }} fontSize="large" />
                    }>
                      <ArrowDownward fontSize="large" style={{ color: 'orange'}} />
                    </Show>
                  </Show>
                  <Box sx={{ marginLeft: 2 }}>
                    <Typography sx={{ fontSize: 14 }} color="text.secondary">
                      {
                        i() !== status.pendingUpdates.length - 1 ? 
                        (willSkip(c) ? 'Skippable next image hash' : 'Next image hash') : 'Final image hash'
                      }
                    </Typography>
                    <Typography variant="code" noWrap>
                      {c.imageHash}
                    </Typography>
                    <Typography variant="code" ml='0.5rem'>
                      <a href="#" onClick={() => setInput2(c.imageHash)}>{"[->]"}</a>
                    </Typography>
                    <Typography sx={{ fontSize: 14 }} color="text.secondary">
                      Signature
                    </Typography>
                    <Typography variant="code" style={{ "overflow-wrap": 'break-word'}} flexWrap="wrap">
                      {Hex.fromBytes(SequenceSignature.encodeSignature(c.signature))}
                    </Typography>
                    <Typography variant="code" ml='0.5rem'>
                      <a href="#" onClick={() => setInput2(Hex.fromBytes(SequenceSignature.encodeSignature(c.signature)))}>{"[->]"}</a>
                    </Typography>
                    <Show when={skipSignature(c)} keyed>
                      {(ssig) => <>
                      <Typography sx={{ fontSize: 14 }} color="text.secondary">
                        Skip signature
                      </Typography>
                      <Typography variant="code" style={{ "overflow-wrap": 'break-word'}} flexWrap="wrap">
                        {Hex.fromBytes(SequenceSignature.encodeSignature(ssig))}
                      </Typography>
                      <Typography variant="code" ml='0.5rem'>
                        <a href="#" onClick={() => setInput2(Hex.fromBytes(SequenceSignature.encodeSignature(ssig)))}>{"[->]"}</a>
                      </Typography>
                      </>}
                    </Show>
                  </Box>
                </Box>
              </ListItem>
              <Divider/>
            </>
          }</For>
        </List>
      </>}
    </Show>
  </Box>
}
