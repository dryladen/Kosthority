import { auth } from "@/lib/auth/server";

type Options<T> = {
  queryFn: {
    (): Promise<T>;
  };
  serverErrorMessage?: string;
  isProtected?: boolean;
};

export async function executeQuery<T>({
  queryFn,
  isProtected = true,
}: Options<T>) {
  try {
    if (isProtected) {
      const { data: session } = await auth.getSession();
      if (!session?.user) throw new Error("Not authorized");
    }
    return await queryFn();
  } catch (error) {
    return null;
  }
}
