import React from 'react';
import { Box, Button, Card, CircularProgress, Stack, Tooltip, Typography } from '@mui/material';
import { AddPhotoAlternateOutlined, CollectionsOutlined, OpenInNew, PictureAsPdfOutlined } from '@mui/icons-material';
import PDFViewer from '../../../AbonentPetition/PDFViewer';

interface ArizaPdfPanelProps {
  ariza: any;
  pdfFileUrl: string | null;
  isLoadingPdf: boolean;
  pdfContainerHeight: number;
  onFetchPdf: () => void;
  onOpenImageModal: () => void;
  onOpenPasteImage: () => void;
  onResizeStart: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export const ArizaPdfPanel: React.FC<ArizaPdfPanelProps> = ({
  ariza,
  pdfFileUrl,
  isLoadingPdf,
  pdfContainerHeight,
  onFetchPdf,
  onOpenImageModal,
  onOpenPasteImage,
  onResizeStart
}) => {
  return (
    <Card
      elevation={0}
      sx={{
        p: 2,
        borderRadius: 2.5,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <PictureAsPdfOutlined color="primary" />
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            Biriktirilgan hujjat va PDF fayl
          </Typography>
        </Stack>

        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Button
            size="small"
            variant={pdfFileUrl ? 'outlined' : 'contained'}
            color="primary"
            startIcon={isLoadingPdf ? <CircularProgress size={14} color="inherit" /> : <PictureAsPdfOutlined />}
            onClick={onFetchPdf}
            disabled={isLoadingPdf}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            {isLoadingPdf ? 'Yuklanmoqda...' : pdfFileUrl ? 'Qayta yuklash' : 'Tozamakondan PDF faylni ochish'}
          </Button>

          {pdfFileUrl && (
            <Button
              size="small"
              variant="outlined"
              color="secondary"
              startIcon={<OpenInNew />}
              onClick={() => {
                const win = window.open();
                if (win) {
                  win.document.write(
                    `<iframe src="${pdfFileUrl}" frameborder="0" style="border:0; top:0px; left:0px; bottom:0px; right:0px; width:100%; height:100%;" allowfullscreen></iframe>`
                  );
                }
              }}
              sx={{ textTransform: 'none', fontWeight: 600 }}
            >
              Yangi oynada
            </Button>
          )}

          <Button
            size="small"
            variant="outlined"
            color="secondary"
            startIcon={<CollectionsOutlined />}
            onClick={onOpenImageModal}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Rasmlar ({(ariza?.tempPhotos || []).length})
          </Button>

          <Button
            size="small"
            variant="outlined"
            color="primary"
            startIcon={<AddPhotoAlternateOutlined />}
            onClick={onOpenPasteImage}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Rasm biriktirish
          </Button>
        </Stack>
      </Box>

      <Box
        sx={{
          height: pdfContainerHeight,
          minHeight: 240,
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 2,
          overflow: 'hidden',
          border: '1px solid',
          borderColor: 'divider'
        }}
      >
        {isLoadingPdf ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
            <CircularProgress size={36} />
          </Box>
        ) : (
          <PDFViewer base64String={pdfFileUrl} onFetchPdf={onFetchPdf} isLoading={isLoadingPdf} />
        )}
      </Box>

      <Tooltip title="Bo'yini sichqoncha bilan cho'zish/kichraytirish" placement="bottom" arrow>
        <Box
          onMouseDown={onResizeStart}
          sx={{
            height: 14,
            mt: 0.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'ns-resize',
            borderRadius: 1,
            '&:hover': {
              bgcolor: 'action.hover',
              '& > div': { bgcolor: 'primary.main' }
            }
          }}
        >
          <Box
            sx={{
              width: 48,
              height: 4,
              borderRadius: 2,
              bgcolor: 'text.disabled',
              transition: 'background-color 0.15s ease'
            }}
          />
        </Box>
      </Tooltip>
    </Card>
  );
};
