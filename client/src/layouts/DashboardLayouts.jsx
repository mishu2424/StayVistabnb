import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar/Sidebar";

const DashboardLayouts = () => {
    return (
        <div className="relative min-h-screen md:flex">
            {/* sidebar */}
            <div><Sidebar></Sidebar></div>

            {/* dashboard */}
            <div className="flex-1 md:ml-72">
                <Outlet></Outlet>
            </div>
        </div>
    );
};

export default DashboardLayouts;