import { Helmet } from "react-helmet-async";
import useRole from "../../../../hooks/useRole";
import AdminStatistics from "../../Admin/ManageUsers/AdminStatistics";
import HostStatistics from "../../Host/HostStatistics";
import GuestStatistics from "../../Guest/GuestStatistics";

const Statistics = () => {
  const [role]=useRole();
  return (
    <>
      <Helmet>
        <title>Statistics | Dashboard</title>
      </Helmet>
      {role==='admin' && <AdminStatistics/>}
      {role==='host' && <HostStatistics/>}
      {role==='guest' && <GuestStatistics/>}
    </>
  );
};

export default Statistics;
