import React, { useEffect, useState } from 'react';
import { Box, CircularProgress } from '@mui/material';
import { CollectionsOutlined } from '@mui/icons-material';
import api from 'utils/api';

interface ThumbnailItemProps {
  fileId: string;
  onClick: () => void;
}

/** Kichik rasm prevyusi (Lazy blob yuklovchi) */
export const ThumbnailItem: React.FC<ThumbnailItemProps> = ({ fileId, onClick }) => {
  const [src, setSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    api
      .get(`/fetchTelegram/${fileId}`, { responseType: 'blob', headers: { 'hide-error': true } })
      .then((res) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(res.data);
        setSrc(objectUrl);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      if (objectUrl) {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {}
      }
    };
  }, [fileId]);

  return (
    <Box
      onClick={onClick}
      sx={{
        width: 100,
        height: 75,
        borderRadius: 2,
        overflow: 'hidden',
        border: '1.5px solid',
        borderColor: 'divider',
        cursor: 'pointer',
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'action.hover',
        transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        '&:hover': {
          borderColor: 'primary.main',
          transform: 'translateY(-2px)',
          boxShadow: 2
        }
      }}
    >
      {loading ? (
        <CircularProgress size={18} />
      ) : src ? (
        <Box component="img" src={src} alt="Dalolatnoma surati" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <CollectionsOutlined color="action" fontSize="small" />
      )}
    </Box>
  );
};
