"use client";

import { ReactNode } from "react";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@mui/material/styles";
import { theme } from "@/theme/muiTheme";
import { CustomerImportProvider } from "@/context/CustomerImportContext";
import { ContactImportProvider } from "@/context/ContactImportContext";
import { CustomerFieldLabelProvider } from "@/context/customer/CustomerFieldLabelContext";
import { ThemeProviderCustom } from "@/context/ThemeContext";
import { AIAgentDialogProvider } from "@/context/AIAgentDialogContext";

export default function ClientProviders({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <ThemeProviderCustom>
        <CustomerImportProvider>
          <ContactImportProvider>
            <CustomerFieldLabelProvider>
              <AIAgentDialogProvider>
              <ThemeProvider theme={theme}>{children}</ThemeProvider>
              </AIAgentDialogProvider>
            </CustomerFieldLabelProvider>
          </ContactImportProvider>
        </CustomerImportProvider>
      </ThemeProviderCustom>
    </AuthProvider>
  );
}