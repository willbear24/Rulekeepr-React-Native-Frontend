import { useCallback, useContext, useEffect, useState } from "react";
import { UserContext } from "../contexts/userContext";
import { ApiError } from "../services/api_client";

// fetcher receives the signed-in token. deps are extra values that should re-run the request when they change (the fetcher itself is not a dependency).

export function useApiQuery(fetcher, deps = []) {
  const { token } = useContext(UserContext);
  const [state, setState] = useState({ data: null, error: null, isLoading: true });
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    if (!token) return undefined;

    let cancelled = false;
    setState((current) => ({ ...current, error: null, isLoading: true }));
    fetcher(token).then(
      (data) => {
        if (!cancelled) setState({ data, error: null, isLoading: false });
      },
      (error) => {
        if (!cancelled) setState({ data: null, error, isLoading: false });
      }
    );

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, reloadCount, ...deps]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  return { ...state, reload };
}

// mutator receives the signed-in token followed by the arguments passed to mutate.
export function useApiMutation(mutator) {
  const { token } = useContext(UserContext);
  const [state, setState] = useState({ isLoading: false, error: null });

  const mutate = useCallback(
    async (...args) => {
      if (!token) {
        throw new ApiError("Log in to continue.");
      }

      setState({ isLoading: true, error: null });
      try {
        const result = await mutator(token, ...args);
        setState({ isLoading: false, error: null });
        return result;
      } catch (error) {
        setState({ isLoading: false, error });
        throw error;
      }
    },
    [token, mutator]
  );

  return { mutate, ...state };
}
