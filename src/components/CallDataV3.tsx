import { commons } from "@0xsequence/core";
import { factoryAbi, mainModuleAbi, mainModuleUpgradableAbi, walletContracts } from "@0xsequence/abi";
import {
  Box,
  Grid,
  Paper,
  Typography,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemText,
} from "@suid/material";
import { Component, For } from "solid-js";
import { ethers } from "ethers";
import { Payload } from "@0xsequence/wallet-primitives";

const TransactionView: Component<{
  tx: Payload.Call;
  chain: number | undefined;
  walletAddress: string | undefined;
}> = (props) => {
  const decodeData = (calldata: string) => {
    let parsedTx = undefined;
    try {
      const mainModuleUpgradableInterface = new ethers.Interface(
        mainModuleUpgradableAbi
      );
      parsedTx = mainModuleUpgradableInterface.parseTransaction({
        data: calldata,
      });
    } catch {}

    try {
      const mainModuleInterface = new ethers.Interface(
        mainModuleAbi
      );
      parsedTx = mainModuleInterface.parseTransaction({ data: calldata });
    } catch {}

    try {
      const walletFactoryInterface = new ethers.Interface(
        factoryAbi
      );
      parsedTx = walletFactoryInterface.parseTransaction({ data: calldata });
    } catch {}

    return parsedTx;
  };

  const parsedTx = decodeData(ethers.hexlify(props.tx.data));

  return (
    <Box sx={{ marginBottom: "15px", textAlign: "left" }}>
      <Card
        sx={{ borderRadius: "5px", backgroundColor: "#f5f5f5", padding: "5px" }}
      >
        <CardContent sx={{ padding: "5px" }}>
          <List disablePadding>
            <For
              each={[
                { label: "delegateCall", value: String(props.tx.delegateCall) },
                {
                  label: "behaviorOnError",
                  value: String(props.tx.behaviorOnError),
                },
                {
                  label: "gasLimit",
                  value: ethers.formatUnits(props.tx.gasLimit, "wei"),
                },
                { label: "to", value: props.tx.to },
                {
                  label: "value",
                  value: ethers.formatUnits(props.tx.value, "wei"),
                },
                {
                  label: "data",
                  value: ethers.hexlify(props.tx.data),
                },
              ]}
            >
              {(item: any) => (
                <ListItemText
                  primary={
                    <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
                      {item.label}:{" "}
                      <Typography variant="code" component="span">
                        {item.value}
                      </Typography>
                    </Typography>
                  }
                />
              )}
            </For>
            {parsedTx &&
              (parsedTx.name === "execute" ? (
                <CallDataView
                  tx={parsedTx}
                  chain={props.chain}
                  walletAddress={props.walletAddress}
                  calldata={ethers.hexlify(props.tx.data)}
                />
              ) : (
                <ListItem disablePadding>
                  <Card
                    sx={{
                      borderRadius: "5px",
                      backgroundColor: "#E0E0F8",
                      padding: "5px",
                    }}
                  >
                    <CardContent sx={{ padding: "5px" }}>
                      <Typography
                        variant="code"
                        sx={{
                          fontSize: 12,
                          fontWeight: "bold",
                          color: "text.secondary",
                        }}
                      >
                        {parsedTx.signature}
                      </Typography>
                      <List disablePadding>
                        {parsedTx.args.map((item) => (
                          <ListItemText
                            primary={
                              <Typography
                                sx={{ fontSize: 12, color: "text.secondary" }}
                                variant="code"
                              >
                                {item}
                              </Typography>
                            }
                          />
                        ))}
                      </List>
                    </CardContent>
                  </Card>
                </ListItem>
              ))}
          </List>
        </CardContent>
      </Card>
    </Box>
  );
};

export const CallDataView: Component<{
  tx: ethers.TransactionDescription;
  chain?: number;
  walletAddress?: string;
  calldata?: string;
}> = (props) => {
  const [txs, nonce, signature] = props.tx.args;
  const decodedNonce = commons.transaction.decodeNonce(nonce);

  return (
    <Box sx={{ padding: "10px", textAlign: "left" }}>
      <Paper
        sx={{ borderRadius: "5px", padding: "15px", marginBottom: "30px" }}
      >
        <Typography sx={{ fontSize: 16, fontWeight: "bold" }} gutterBottom>
          Transactions
        </Typography>
        {txs && txs.length > 0 && (
          <Grid container direction={"column"} gap={1}>
            {txs.map((tx: Payload.Call) => (
              <TransactionView
                tx={tx}
                walletAddress={props.walletAddress}
                chain={props.chain}
              />
            ))}
          </Grid>
        )}
      </Paper>
      <Paper
        sx={{ borderRadius: "5px", padding: "15px", marginBottom: "30px" }}
      >
        <Typography sx={{ fontSize: 16, fontWeight: "bold" }} gutterBottom>
          Nonce
        </Typography>
        <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
          raw:{" "}
          <Typography variant="code" component="span">
            {ethers.formatUnits(nonce, "wei")}
          </Typography>
        </Typography>
        <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
          space:{" "}
          <Typography variant="code" component="span">
            {ethers.formatUnits(decodedNonce[0], "wei")}
          </Typography>
        </Typography>
        <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
          nonce:{" "}
          <Typography variant="code" component="span">
            {ethers.formatUnits(decodedNonce[1], "wei")}
          </Typography>
        </Typography>
      </Paper>
      <Paper
        sx={{ borderRadius: "5px", padding: "15px", marginBottom: "30px" }}
      >
        <Typography sx={{ fontSize: 16, fontWeight: "bold" }} gutterBottom>
          Signature
        </Typography>
        <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
          <Typography variant="code">{signature}</Typography>
        </Typography>
        {signature !== "0x" && (
          <Typography variant="code" ml="0.5rem">
            <a
              href={`${location.pathname}?input=${signature}${
                props.calldata ? `&calldata=${props.calldata}` : ""
              }${props.chain ? `&chain=${props.chain}` : ""}${
                props.walletAddress ? `&wallet=${props.walletAddress}` : ""
              }`}
            >
              {"[->]"}
            </a>
          </Typography>
        )}
      </Paper>
    </Box>
  );
};
