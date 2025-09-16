import { useQuery } from "@tanstack/react-query";
import useAxiosCommon from "./useAxiosCommon";

const useBlock = (email="") => {
  const axiosCommon = useAxiosCommon();
  console.log(email);

  const { data: status, isLoading } = useQuery({
    queryKey: ["blocked_user"],
    enabled: !!email,
    queryFn: async () => {
      const { data } = await axiosCommon(`/block-user/${email}`);
      return data.status;
    },
  });
  console.log(status);

  return [status, isLoading];
};

export default useBlock;
