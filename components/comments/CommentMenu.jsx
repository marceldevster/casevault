"use client"
import { useState } from "react"
import IconButton from "@mui/material/IconButton"
import Menu from "@mui/material/Menu"
import MenuItem from "@mui/material/MenuItem"
import ListItemIcon from "@mui/material/ListItemIcon"
import ListItemText from "@mui/material/ListItemText"
import MoreVertIcon from "@mui/icons-material/MoreVert"
import { IoTrashOutline } from "react-icons/io5"
import { LuFlag } from "react-icons/lu"

export default function CommentMenu({ onDelete, onReport }) {
    const [anchor, setAnchor] = useState(null)
    const close = () => setAnchor(null)

    return (
        <>
            <IconButton
                aria-label="Comment options"
                size="small"
                onClick={(e) => setAnchor(e.currentTarget)}
                sx={{ color: "#4b5563", alignSelf: "flex-start", mr: -0.5 }}
            >
                <MoreVertIcon fontSize="small" />
            </IconButton>

            <Menu
                anchorEl={anchor}
                open={Boolean(anchor)}
                onClose={close}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
            >
                {onDelete && (
                    <MenuItem
                        onClick={() => {
                            close()
                            onDelete()
                        }}
                        sx={{ color: "error.main" }}
                    >
                        <ListItemIcon sx={{ minWidth: 32, color: "error.main" }}>
                            <IoTrashOutline className="text-lg" />
                        </ListItemIcon>
                        <ListItemText>Delete</ListItemText>
                    </MenuItem>
                )}

                {onReport && (
                    <MenuItem
                        onClick={() => {
                            close()
                            onReport()
                        }}
                    >
                        <ListItemIcon sx={{ minWidth: 32 }}>
                            <LuFlag className="text-lg" />
                        </ListItemIcon>
                        <ListItemText>Report</ListItemText>
                    </MenuItem>
                )}
            </Menu>
        </>
    )
}