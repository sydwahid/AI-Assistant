import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { AppContext } from "./useAppContext";

axios.defaults.baseURL = import.meta.env.VITE_SERVER_URL;

export const AppContextProvider = ({ children }) => {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [chats, setChats] = useState([]);
    const [selectedChat, setSelectedChat] = useState(null);
    const [theme, setTheme] = useState(localStorage.getItem("theme") || "light");
    const [token, setToken] = useState(localStorage.getItem("token") || null);
    const [loadingUser, setLoadingUser] = useState(true);

    const fetchUser = useCallback(async () => {
        if (!token) {
            setUser(null);
            setLoadingUser(false);
            return;
        }

        try {
            const { data } = await axios.get("/api/user/data", {
                headers: { Authorization: token },
            });
            if (data.success) {
                setUser(data.user);
            } else {
                localStorage.removeItem("token");
                setToken(null);
                setUser(null);
                toast.error(data.message);
            }
        } catch (error) {
            if (error.response?.status === 401) {
                localStorage.removeItem("token");
                setToken(null);
                setUser(null);
            } else {
                toast.error(error.message);
            }
        } finally {
            setLoadingUser(false);
        }
    }, [token]);

    const fetchUsersChats = useCallback(async (allowAutoCreate = true) => {
        if (!token) return;

        try {
            const { data } = await axios.get("/api/chat/get", {
                headers: { Authorization: token },
            });
            if (!data.success) {
                toast.error(data.message);
                return;
            }

            if (data.chats.length === 0 && allowAutoCreate) {
                const created = await axios.get("/api/chat/create", {
                    headers: { Authorization: token },
                });
                if (created.data?.success) {
                    const refreshed = await axios.get("/api/chat/get", {
                        headers: { Authorization: token },
                    });
                    if (refreshed.data?.success) {
                        setChats(refreshed.data.chats);
                        setSelectedChat(refreshed.data.chats[0] || null);
                    }
                }
                return;
            }

            setChats(data.chats);
            setSelectedChat((prev) => {
                if (!prev) return data.chats[0] || null;
                return data.chats.find((c) => c._id === prev._id) || data.chats[0] || null;
            });
        } catch (error) {
            toast.error(error.message);
        }
    }, [token]);

    const createNewChat = useCallback(async () => {
        try {
            if (!user) return toast("Login to create a new chat");
            navigate("/");
            const { data } = await axios.get("/api/chat/create", {
                headers: { Authorization: token },
            });
            if (!data.success) {
                toast.error(data.message || "Could not create chat");
                return;
            }
            const refreshed = await axios.get("/api/chat/get", {
                headers: { Authorization: token },
            });
            if (refreshed.data?.success) {
                setChats(refreshed.data.chats);
                setSelectedChat(refreshed.data.chats[0] || null);
            }
        } catch (error) {
            toast.error(error.message);
        }
    }, [navigate, token, user]);

    useEffect(() => {
        if (theme === "dark") {
            document.documentElement.classList.add("dark");
        } else {
            document.documentElement.classList.remove("dark");
        }
        localStorage.setItem("theme", theme);
    }, [theme]);

    useEffect(() => {
        if (user) {
            fetchUsersChats();
        } else {
            setChats([]);
            setSelectedChat(null);
        }
    }, [user, fetchUsersChats]);

    useEffect(() => {
        if (token) {
            fetchUser();
        } else {
            setUser(null);
            setLoadingUser(false);
        }
    }, [token, fetchUser]);

    const value = {
        navigate,
        user,
        setUser,
        fetchUser,
        chats,
        setChats,
        selectedChat,
        setSelectedChat,
        theme,
        setTheme,
        createNewChat,
        loadingUser,
        fetchUsersChats,
        token,
        setToken,
        axios,
    };

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    );
};
