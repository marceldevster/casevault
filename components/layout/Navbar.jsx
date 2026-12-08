'use client'
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { FaRegUserCircle } from "react-icons/fa";
import { GiHamburgerMenu } from "react-icons/gi";
import { Denk_One, Playfair_Display } from 'next/font/google';
import { signOut } from 'firebase/auth';
import { auth } from '@/config/firebase';
import { useAuth } from '@/context/AuthContext';
import ThemeDialog from '../ThemeDialog';

// MUI
import Avatar from '@mui/material/Avatar';
import Drawer from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import ListItemIcon from '@mui/material/ListItemIcon';

// Icons
import HomeIcon from '@mui/icons-material/Home';
import ExploreIcon from '@mui/icons-material/Explore';
import EditNoteIcon from '@mui/icons-material/EditNote';
import FolderIcon from '@mui/icons-material/Folder';
import ContactMailIcon from '@mui/icons-material/ContactMail';
import PersonIcon from '@mui/icons-material/Person'
import { DarkMode, Logout, SettingsInputAntenna, SettingsInputHdmi } from '@mui/icons-material';
import { SettingsIcon } from 'lucide-react';
import Logo from '../Logo';

const font = Denk_One({
    subsets: ["latin"],
    weight: ["400"],
});
const fontu = Playfair_Display({
    subsets: ["latin"],
    weight: ["800",],
});

const Navbar = () => {

    const { user, loading: authLoading, openAuth } = useAuth();
    const router = useRouter();
    const pathname = usePathname();

    // LEFT drawer
    const [drawerOpen, setDrawerOpen] = useState(false);

    // RIGHT drawer
    const [rightDrawerOpen, setRightDrawerOpen] = useState(false);

    const toggleDrawer = (open) => () => {
        setDrawerOpen(open);
    };

    const toggleRightDrawer = (open) => () => {
        setRightDrawerOpen(open);
    };
    const [openTheme, setOpenTheme] = useState(false);
    const navLinks = [
        { label: "Home", url: "/", icon: <HomeIcon /> },
        { label: "Explore", url: "/explore", icon: <ExploreIcon /> },
        { label: "Write Case", url: "/writecase", icon: <EditNoteIcon /> },
        { label: "About", url: "/vault", icon: <FolderIcon /> },
        { label: "Contact", url: "/contact", icon: <ContactMailIcon /> },
    ];
    const naviLinks = [
        { label: "Profile", url: "/profile", icon: <PersonIcon /> },
        { type: "theme" },
        //{ label: "Settings", url: "", icon: <SettingsIcon /> },
        //{ label: "My Vault", url: "/vault", icon: <FolderIcon /> },
        //{ label: "Contact", url: "/contact", icon: <ContactMailIcon /> },
    ];

    return (
        <section className='sticky top-0 z-50 bg-[#f5f5f5] dark:bg-neutral-900'>
            <nav className='flex items-center justify-between md:px-10 px-4 py-4 lg:py-6 shadow-md font-semibold lg:px-20'>
                <div className='flex items-center gap-4'>
                    {/* Hamburger */}
                    <button
                        onClick={toggleDrawer(true)}
                        className='lg:hidden ml-3 text-xl text-[#233D4C] dark:text-[#f5f5f5]/80'
                    >
                        <GiHamburgerMenu />
                    </button>

                    {/* Logo */}
                    <Link href={"/"} className="flex items-center gap-2">
                        <h1 className={`text-xl text-[#233D4C] dark:text-[#f5f5f5]/90 md:text-2xl ${font.className}`}>
                            Case<span className='font-bold'>Vault</span>
                        </h1>
                    </Link>
                </div>

                {/* Desktop Nav */}
                <div className='gap-10 lg:flex hidden items-center'>
                    {navLinks.map((item, index) => (
                        <Link
                            key={index}
                            href={item.url}
                            className={`transition-colors ${pathname === item.url
                                ? "text-[#F97316]"
                                : "text-[#233D4C] dark:text-[#f5f5f5] hover:text-[#F97316]"
                                } text-[18px] ${fontu.className}`}
                        >
                            {item.label}
                        </Link>
                    ))}
                </div>
                <div></div>

                {/* User */}
                <div className='flex items-center'>
                    {authLoading ? (
                        <div className="w-9 h-9" />
                    ) : user ? (
                        <Avatar
                            alt={user?.displayName || user?.email}
                            src={user?.photoURL || ""}
                            sx={{ width: 36, height: 36 }}
                            className='cursor-pointer'
                            onClick={toggleRightDrawer(true)}
                        />
                    ) : (
                        <button
                            type="button"
                            onClick={() => openAuth("signin")}
                            className='ml-10 flex items-center gap-1 text-[#f5f5f5] rounded-full md:px-6 md:py-2 bg-[#233D4C] hover:bg-[#F97316] hover:text-[#233D4C] cursor-pointer'
                        >
                            <span className='max-md:hidden'>Sign In</span>
                            <FaRegUserCircle className='text-xl' />
                        </button>
                    )}
                </div>

                {/* LEFT Drawer */}
                <Drawer
                    anchor="left"
                    open={drawerOpen}
                    onClose={toggleDrawer(false)}
                >
                    <Box
                        sx={{ width: 270 }}
                        className="bg-[#f5f5f5] h-full flex flex-col text-[#233D4C] dark:bg-neutral-800 dark:text-[#d6d6d6]"
                    >
                        <div className="p-4 border-b border-gray-300 dark:border-gray-500">
                            <Link href={"/"}>
                                <h1 className={`text-xl text-[#4a879c] md:text-2xl dark:text-[#f5f5f5]/90 ${font.className}`}>
                                    Case<span className='font-bold'>Vault</span>
                                </h1>
                            </Link>
                        </div>

                        <List>
                            {navLinks.map((item, index) => {
                                const active = pathname === item.url;

                                return (
                                    <ListItem key={index} disablePadding>
                                        <ListItemButton
                                            onClick={() => {
                                                router.push(item.url);
                                                setDrawerOpen(false);
                                            }}
                                            sx={{
                                                backgroundColor: active ? "rgba(220, 194, 179, 0.1)" : "transparent",
                                                '&:hover': { backgroundColor: "#f0f0f0" },
                                            }}
                                        >
                                            <ListItemIcon sx={{ color: "#d6d6d6" }}>
                                                {item.icon}
                                            </ListItemIcon>

                                            <ListItemText primary={item.label} />
                                        </ListItemButton>
                                    </ListItem>
                                );
                            })}
                        </List>
                    </Box>
                </Drawer>

                {/* RIGHT Drawer (Profile) */}
                <Drawer
                    anchor="right"
                    open={rightDrawerOpen}
                    onClose={toggleRightDrawer(false)}
                >
                    <Box
                        sx={{ width: 270 }}
                        className="bg-[#f5f5f5] h-full flex flex-col text-[#233D4C] dark:bg-neutral-800 dark:text-[#d6d6d6]"
                    >

                        {/* User Info */}
                        <div className="p-4 border-b border-gray-300 flex items-center gap-3 dark:border-gray-500">
                            {user ? (
                                <>
                                    <Avatar
                                        src={user?.photoURL || ""}
                                        alt={user?.displayName || user?.email}
                                    />
                                    <div>
                                        <p className="text-sm font-semibold">
                                            {user?.displayName}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            {user?.email}
                                        </p>
                                    </div>
                                </>
                            ) : (
                                <Link href="/signin">Sign In</Link>
                            )}
                        </div>

                        {/* Same Links */}
                        <List>
                            {naviLinks.map((item, index) => {

                                if (item.type === "theme") {
                                    return (
                                        <ListItem key={index} disablePadding>
                                            <ListItemButton onClick={() => setOpenTheme(true)}>
                                                <ListItemIcon sx={{ color: "#233D4C" }}>
                                                    <DarkMode />
                                                </ListItemIcon>
                                                <ListItemText primary="Theme" />
                                            </ListItemButton>
                                        </ListItem>
                                    )
                                }

                                const active = pathname === item.url;

                                return (
                                    <ListItem key={index} disablePadding>
                                        <ListItemButton
                                            onClick={() => {
                                                router.push(item.url);
                                                setRightDrawerOpen(false);
                                            }}
                                            sx={{
                                                backgroundColor: active ? "#FFE4D6" : "transparent",
                                                '&:hover': { backgroundColor: "#f0f0f0" },
                                            }}
                                        >
                                            <ListItemIcon sx={{ color: "#233D4C" }}>
                                                {item.icon}
                                            </ListItemIcon>

                                            <ListItemText primary={item.label} />
                                        </ListItemButton>
                                    </ListItem>
                                );
                            })}

                            <ThemeDialog open={openTheme} onClose={() => setOpenTheme(false)} />
                        </List>
                        {/* Logout */}
                        {user && (
                            <div className="mt-auto p-4 border-t border-gray-300 dark:border-gray-500 cursor-pointer">
                                <div className='flex gap-3 items-center'>
                                    <Logout />
                                    <button
                                        onClick={async () => {
                                            try {
                                                await signOut(auth);
                                                setRightDrawerOpen(false);
                                                router.push("/");
                                            } catch (error) {
                                                console.error(error);
                                            }
                                        }}
                                        className="text-sm text-red-500 cursor-pointer"
                                    >
                                        Sign Out
                                    </button>
                                </div>
                            </div>
                        )}

                    </Box>
                </Drawer>

            </nav>
        </section>
    )
}

export default Navbar
