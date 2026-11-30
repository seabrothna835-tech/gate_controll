import React, { useCallback, useEffect, useMemo, useState } from "react";
import { PiTruckFill } from "react-icons/pi";
import { useNavigate, useOutletContext } from "react-router-dom";
import ContextMenu from "../Components/ContextMenu";
import { FaRegEye } from "react-icons/fa";
import { IoMdLogIn, IoMdLogOut } from "react-icons/io";
import { BiSolidDetail } from "react-icons/bi";
import { keycloak } from "../keyCloak";
import { GiCargoCrate } from "react-icons/gi";
import Pagination from "../Components/Pagination";
import { useDispatch } from "react-redux";
import { setGateIn, setGateOut, setGateOutCallId } from "../Store/Filter/Activate";


function ListGateCall() {
    const url_vite = import.meta.env.VITE_API_URL || DEFAULT_API_BASE;
    const navigate = useNavigate();
    const { activeMode } = useOutletContext();
    const isActiveLightMode = Boolean(activeMode);

    const mutedText = isActiveLightMode ? "text-lightModeSubTitle" : "text-darkModeSubTitle";
    const fieldStyle = `min-w-0 rounded-lg border px-3 py-2 text-sm
        placeholder:opacity-100
        focus:outline-none focus:ring-2 focus:ring-blue-600
        ${isActiveLightMode
            ? "border-gray-300 bg-lightModeBg text-gray-500 placeholder:text-gray-400"
            : "border-darkBorder bg-darkModeBg text-darkModeContent placeholder:text-gray-500"
        }`;
    const surface = isActiveLightMode ? "border-slate-200 bg-white" : "border-darkBorder bg-[#0B1220]";

    const [dataCargo, setDataCargo] = useState([]);
    const [dataTruck, setDataTruck] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [isCargoLoading, setIsCargoLoading] = useState(false);
    const [cargoError, setCargoError] = useState("");
    const [truckSearch, setTruckSearch] = useState("");
    const [cargoSearch, setCargoSearch] = useState("");
    const [containers, setContainers] = useState(null);

    const getCallId = (row) =>
        row?.GateCalluid ??
        row?.gatecallid ??
        row?.GateCallUID ??
        row?.gateCallUid ??
        row?.CallUID ??
        row?.callId ??
        row?.id;

        const dispatch = useDispatch();

    const handleGateOut = (callId) => {
        dispatch(setGateIn(false));
        dispatch(setGateOut(true));
        dispatch(setGateOutCallId(callId));
    };

    const handleGateIn = (callId) => {
        dispatch(setGateOut(false));
        dispatch(setGateIn(true));
        if (callId) {
            dispatch(setGateOutCallId(callId));
        }
    };
    
    // =============== Pagination ===================
    const [currentPage, setCurrentPage] = useState(1);
    const dataPerPage = 6;

    const filtered = useMemo(() => dataTruck, [dataTruck]);
    const totalPages = Math.ceil(filtered.length / dataPerPage);

    const PageData = filtered.slice(
        (currentPage - 1) * dataPerPage,
        currentPage * dataPerPage
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [dataTruck]);

    useEffect(() => {
        if (currentPage > totalPages && totalPages > 0) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const truckColumns = [
        { name: "Truck Number", accessor: "TruckNumber" },
        { name: "Truck Company", accessor: "TruckCompany" },
        { name: "Driver Name", accessor: "DriverName" },
        { name: "Driver ID", accessor: "DriverId" },
        { name: "Gate Status", accessor: "CallStatus" },
        { name: "Pickup / Dropoff", accessor: "DropOffOrPickUp" },
        { name: "Terminal", accessor: "Terminal" },
        { name: "Gate In Time", accessor: "GateInTime" },
        { name: "Gate Out Time", accessor: "GateOutTime" },
    ];

    const gatecallColumns = [
        { name: "CONTAINER ID", accessor: "ContainerId" },
        { name: "BL NUMBER", accessor: "BLNumber" },
        { name: "LENGTH", accessor: "ContainerLength" },
        { name: "FULL / EMPTY", accessor: "FullOrEmpty" },
        { name: "GROSS WEIGHT", accessor: "ContGrossWeight" },
        { name: "TARE WEIGHT", accessor: "ContTareWeight" },
        { name: "VGM", accessor: "VGM" },
        { name: "CARGO STATUS", accessor: "CargoStatus" },
    ];

    const [contextMenu, setContextMenu] = useState({
        visible: false,
        x: 0,
        y: 0,
        row: null,
    });

    const handleContextMenu = (event, row) => {
        event.preventDefault();
        setContextMenu({
            visible: true,
            x: event.pageX,
            y: event.pageY,
            row,
        });
    };

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");
        try {
            await keycloak.updateToken(30);
            const response = await fetch(`https://ms-uat.ppap.com.kh/api/tos/rgs-trucks`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${keycloak.token}`,
                },
            });

            if (keycloak.token) {
                localStorage.setItem("token", keycloak.token);
            }

            if (!response.ok) {
                throw new Error(`Failed to fetch gate information (${response.status})`);
            }

            const data = await response.json();
            if (!Array.isArray(data?.data)) {
                throw new Error("Invalid gate response: expected data to be an array.");
            }

            setDataTruck(data.data);

            const firstCallId = getCallId(data.data[0]);
            if (firstCallId) {
                setContainers(firstCallId);
            } else {
                setContainers(null);
                setDataCargo([]);
            }
        } catch (error) {
            if (error.name !== "AbortError") {
                console.error("Error fetching gate call data:", error);
                setLoadError("ពុំអាចទាញយកទិន្ន័យបាន។");
                setDataTruck([]);
            }
        } finally {
            setIsLoading(false);
        }
    }, [url_vite]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleClear = useCallback(() => {
        setTruckSearch("");
        setCargoSearch("");
        setDataCargo([]);
        setCargoError("");
        fetchData();
    }, [fetchData]);

    const handleSearch = async () => {
        const trimmedCargo = cargoSearch.trim();
        const trimmedTruck = truckSearch.trim();

        if (!trimmedCargo && !trimmedTruck) {
            handleClear();
            return;
        }

        setIsLoading(true);
        setLoadError("");
        try {
            await keycloak.updateToken(30);
            const res = await fetch(`${url_vite}/api/gate/searchinfo`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${keycloak.token}`,
                },
                body: JSON.stringify({
                    gatecallCargo: {
                        ContainerId: trimmedCargo,
                    },
                    gatecall: {
                        TruckNumber: trimmedTruck,
                    },
                }),
            });

            if (!res.ok) {
                throw new Error(`Failed to fetch gate information (${res.status})`);
            }

            const data = await res.json();
            const gateInfo = data?.data ?? [];
            if (!Array.isArray(gateInfo)) {
                throw new Error("Invalid response: expected data to be an array.");
            }

            setDataTruck(gateInfo);

            const firstCallId = getCallId(gateInfo[0]);
            if (firstCallId) {
                setContainers(firstCallId);
            } else {
                setContainers(null);
                setDataCargo([]);
            }
        } catch (error) {
            console.error("Error fetching gate call data:", error);
            setLoadError("មានបញ្ហាក្នុងការស្វែងរក...");
            setDataTruck([]);
            setContainers(null);
            setDataCargo([]);
        } finally {
            setIsLoading(false);
        }
    };

    const contextMenuItems = [
        {
            key: "view",
            label: "មើលព័ត៌មានលម្អិត",
            icon: <FaRegEye />,
            className: "text-green-400",
            onClick: (row) => {
                const callId = getCallId(row);
                if (!callId) {
                    console.error("Cannot view details: selected row has no gate-call ID.");
                    return;
                }
                navigate(`https://ms-uat.ppap.com.kh/api/tos/rgs-trucks/717107`, {
                    state: { gateCall: row },
                });
            },
        },
        {
            key: "gate-in",
            label: "អនុញ្ញាតចូល",
            icon: <IoMdLogIn />,
            className: "text-blue-400",
            onClick: (row) => {
                handleGateIn(getCallId(row));
            },
        },
        {
            key: "gate-out",
            label: "អនុញ្ញាតចេញ",
            icon: <IoMdLogOut className="rotate-180" />,
            className: "text-red-400",
            onClick: (row) => {
                const callId = getCallId(row);
                if (!callId) {
                    console.error("Cannot start gate-out: selected row has no gate-call ID.");
                    return;
                }
                handleGateOut(callId);
            },
        },
    ];

    useEffect(() => {
        if (!containers) {
            return;
        }

        let cancelled = false;

        const fetchCargoData = async () => {
            setIsCargoLoading(true);
            setCargoError("");
            setDataCargo([]);

            try {
                await keycloak.updateToken(30);
                const endpoint = `https://ms-uat.ppap.com.kh/api/tos/rgs-trucks/717105`;
                const response = await fetch(endpoint, {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${keycloak.token}`,
                    },
                });

                if (!response.ok) {
                    throw new Error(`Failed to fetch cargo information (${response.status})`);
                }

                const data = await response.json();
                console.log("Cargo response for ID", containers, ":", data);

                const rawContainers = Array.isArray(data?.data)
                    ? data.data[0]?.containers ?? data.data[0]?.cargos ?? data.data[0]?.gatecallCargo ?? []
                    : data?.data?.containers ?? data?.data?.cargos ?? data?.data?.gatecallCargo ?? data?.containers ?? [];

                if (!Array.isArray(rawContainers)) {
                    throw new Error("Invalid gate response: expected containers to be an array.");
                }

                if (!cancelled) {
                    setDataCargo(rawContainers);
                }
            } catch (error) {
                if (!cancelled) {
                    console.error("Error fetching cargo data:", error);
                    setCargoError(
                        error instanceof Error
                            ? error.message
                            : "Unable to load cargo information."
                    );
                }
            } finally {
                if (!cancelled) {
                    setIsCargoLoading(false);
                }
            }
        };

        fetchCargoData();

        return () => {
            cancelled = true;
        };
    }, [url_vite, containers]);

    const handleKeyDown = (e) => {
        if (e.key === "Enter") {
            handleSearch();
        }
    };

    return (
        <main className={`min-h-full p-2 font-hanuman sm:p-2 lg:p-4 ${isActiveLightMode ? "text-lightModeTitle" : "text-darkModeContent"}`}>
            <section className={`grid grid-cols-1 items-center gap-4 rounded-2xl border p-4 shadow-sm sm:p-6 lg:grid-cols-2 ${isActiveLightMode ? "border-gray-300 bg-gray-100" : "border-darkBorder bg-darkModeBg"}`}>
                <div className="flex items-center gap-2">
                    <BiSolidDetail className="rounded-xl bg-blue-800 p-2 text-4xl text-white" />
                    <div>
                        <h1 className="text-lg font-bold">រថយន្ត និងកុងតឺន័រ</h1>
                        <p className={`text-sm ${mutedText}`}>ស្វែងរកព័ត៌មានរថយន្ត និងកុងតឺន័រ</p>
                    </div>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    <input
                        type="text"
                        placeholder="ស្វែងរកលេខរថយន្ត..."
                        className={fieldStyle}
                        value={truckSearch}
                        onChange={(e) => setTruckSearch(e.target.value)}
                        onKeyDown={handleKeyDown}
                    />

                    <input
                        type="text"
                        placeholder="ស្វែងរកលេខកុងតឺន័រ..."
                        className={fieldStyle}
                        value={cargoSearch}
                        onChange={(e) => setCargoSearch(e.target.value)}
                        onKeyDown={handleKeyDown}
                    />

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleSearch}
                            disabled={isLoading}
                            className="rounded-lg bg-blue-800 px-4 py-2 text-sm text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-50"
                        >
                            {isLoading ? "កំពុងស្វែងរក..." : "ស្វែងរក"}
                        </button>
                        <button
                            type="button"
                            onClick={handleClear}
                            disabled={isLoading}
                            className={`rounded-lg border px-4 py-2 text-sm transition-colors ${isActiveLightMode
                                ? "border-gray-300 bg-gray-200 text-lightModeTitle hover:bg-gray-300"
                                : "border-darkBorder text-darkModeContent hover:bg-darkBorder"
                                }`}
                        >
                            សម្អាត
                        </button>
                    </div>
                </div>
            </section>

            <section className={`mt-4 rounded-2xl border p-4 shadow-sm sm:p-6 ${isActiveLightMode ? "border-gray-300 bg-gray-100" : "border-darkBorder bg-darkModeBg"}`}>
                <div className="mb-2 flex items-center gap-2">
                    <PiTruckFill className="rounded-xl bg-blue-800 p-2 text-4xl text-white" />
                    <h2 className="text-lg font-bold">ព័ត៌មានរថយន្តចូលចេញ</h2>
                </div>
                <div className={`w-full overflow-x-auto rounded-2xl border shadow-sm ${surface}`}>
                    <table className={`w-full min-w-full ${isActiveLightMode ? "border-lightBorder" : "border-darkBorder"}`}>
                        <thead>
                            <tr>
                                {truckColumns.map((col) => (
                                    <th
                                        key={col.accessor}
                                        className={`px-4 py-2 text-left font-hanuman text-sm uppercase ${isActiveLightMode ? "text-blue-800" : "text-blue-400"}`}
                                    >
                                        {col.name}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${isActiveLightMode ? "divide-gray-300" : "divide-darkBorder"} border-t ${isActiveLightMode ? "border-lightBorder" : "border-darkBorder"}`}>
                            {isLoading || loadError ? (
                                <tr>
                                    <td colSpan={truckColumns.length} className="px-4 py-6 text-center font-hanuman text-sm">
                                        {isLoading ? "កំពុងទាញយកព័ត៌មានរថយន្ត..." : loadError}
                                    </td>
                                </tr>
                            ) : PageData.length === 0 ? (
                                <tr>
                                    <td colSpan={truckColumns.length} className="px-4 py-6 text-center font-hanuman text-sm">
                                        មិនមានព័ត៌មានរថយន្តសម្រាប់បង្ហាញ។
                                    </td>
                                </tr>
                            ) : (
                                PageData.map((truck, index) => {
                                    const rowCallId = getCallId(truck);
                                    const isSelected = rowCallId && rowCallId === containers;
                                    return (
                                        <tr
                                            key={rowCallId ?? index}
                                            onClick={() => {
                                                if (rowCallId) {
                                                    setContainers(rowCallId);
                                                } else {
                                                    console.warn("No gate call ID found on row:", truck);
                                                }
                                            }}
                                            onContextMenu={(event) => handleContextMenu(event, truck)}
                                            className={`cursor-pointer transition-colors ${
                                                isSelected
                                                    ? isActiveLightMode
                                                        ? "bg-blue-50"
                                                        : "bg-blue-950/40"
                                                    : isActiveLightMode
                                                        ? "hover:bg-gray-50"
                                                        : "hover:bg-gray-900"
                                            }`}
                                        >
                                            {truckColumns.map((col) => (
                                                <td key={col.accessor} className="px-4 py-2 text-sm">
                                                    {truck[col.accessor] ?? "—"}
                                                </td>
                                            ))}
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="flex items-center justify-between p-2">
                    <div>
                        ទំព័រទី {currentPage} នៃ {totalPages}
                    </div>
                    {totalPages > 1 && (
                        <div>
                            <Pagination
                                currentPage={currentPage}
                                totalPages={totalPages}
                                onPageChange={setCurrentPage}
                            />
                        </div>
                    )}
                </div>

                <div className="mb-2 mt-4 flex items-center gap-2">
                    <GiCargoCrate className="rounded-xl bg-blue-800 p-2 text-4xl text-white" />
                    <h2 className="text-lg font-bold">ព័ត៌មានកុងតឺន័រ</h2>
                </div>
                <div className={`w-full overflow-x-auto rounded-2xl border shadow-sm ${surface}`}>
                    <table className="w-full min-w-full">
                        <thead>
                            <tr>
                                {gatecallColumns.map((col) => (
                                    <th
                                        key={col.accessor}
                                        className={`px-4 py-2 text-left font-hanuman text-sm uppercase ${isActiveLightMode ? "text-blue-800" : "text-blue-400"}`}
                                    >
                                        {col.name}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${isActiveLightMode ? "divide-gray-300" : "divide-darkBorder"} border-t ${isActiveLightMode ? "border-lightBorder" : "border-darkBorder"}`}>
                            {isCargoLoading || cargoError || dataCargo.length === 0 ? (
                                <tr>
                                    <td colSpan={gatecallColumns.length} className="px-4 py-6 text-center text-sm font-medium">
                                        {isCargoLoading
                                            ? "កំពុងទាញយកទិន្នន័យ..."
                                            : cargoError || "ពុំមានទិន្នន័យសម្រាប់បង្ហាញ។"}
                                    </td>
                                </tr>
                            ) : (
                                dataCargo.map((cargo, index) => (
                                    <tr
                                        key={cargo.CargoID ?? cargo.ContainerId ?? index}
                                        onContextMenu={(event) => handleContextMenu(event, cargo)}
                                        className={`transition-colors ${isActiveLightMode ? "hover:bg-gray-50" : "hover:bg-gray-900"}`}
                                    >
                                        {gatecallColumns.map((col) => (
                                            <td key={col.accessor} className="px-4 py-2 text-sm">
                                                {cargo[col.accessor] ?? "—"}
                                            </td>
                                        ))}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            <ContextMenu
                visible={contextMenu.visible}
                x={contextMenu.x}
                y={contextMenu.y}
                row={contextMenu.row}
                items={contextMenuItems}
                isDark={!isActiveLightMode}
                onClose={() =>
                    setContextMenu((prev) => ({
                        ...prev,
                        visible: false,
                    }))
                }
            />
        </main>
    );
}

export default ListGateCall;