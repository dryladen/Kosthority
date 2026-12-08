import { getErrorMessage } from "@/lib/utils";
import { auth } from "@/lib/auth/server";
import { isRedirectError } from "next/dist/client/components/redirect-error";

type Options<T> = {
  actionFn: {
    (): Promise<T>;
  };
  isProtected?: boolean;
  serverErrorMessage?: string;
  clientSuccessMessage?: string;
};

export async function executeAction<T>({
  actionFn,
  isProtected = true,
  clientSuccessMessage = "Operation was successful",
}: Options<T>): Promise<{ success: boolean; message: string }> {
  try {
    if (isProtected) {
      const { data: session } = await auth.getSession();
      if (!session?.user) throw new Error("Not authorized");
    }
    await actionFn();
    return {
      success: true,
      message: clientSuccessMessage,
    };
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }
    return {
      success: false,
      message: getErrorMessage(error),
    };
  }
}
