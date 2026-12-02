import React from "react";
import ReactDOM from "react-dom/client";
import { Box, ChakraProvider, ColorModeScript } from "@chakra-ui/react";
import App from "./App";
import theme from "./theme";
import "./index.css";


ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ChakraProvider theme={theme}>
      <ColorModeScript  initialColorMode={theme.config.initialColorMode} />
      <Box height="100vh" display="flex" flexDirection="column">
      <App />
      </Box>
    </ChakraProvider>
  </React.StrictMode>
);
