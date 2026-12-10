import { Box, Divider, IconButton, List, ListItem, ListItemButton, TextField, Tooltip, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import useStore from './hooks/useStore';
import { useUiStore } from './hooks/useUiStore';
import useLoaderStore from 'store/loaderStore';
import { useMacroStore } from './hooks/useMacroStore';
import { t } from 'i18next';
import { Delete, ErrorOutlineOutlined, WarningAmberRounded } from '@mui/icons-material';

function FilesList() {
  const { pdfFiles, processFile, removePdfFile } = useStore();
  const { setPdfFileLoading } = useUiStore();
  const { isLoading } = useLoaderStore();
  const { status: macroStatus, results: macroResults } = useMacroStore();
  const isMacroRunning = macroStatus === 'running' || macroStatus === 'stopping';
  const busy = isLoading || isMacroRunning;

  const handleListItemClick = async (file_name: string) => {
    if (busy) return;
    setPdfFileLoading(true);
    await processFile(file_name);
    setPdfFileLoading(false);
  };

  const [searchQuery, setSearchQuery] = useState('');
  useEffect(() => {
    setSearchQuery('');
  }, [pdfFiles]);

  const filteredFiles = pdfFiles.filter(({ file }) => file?.name?.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <Box id="tour-import-files-list" sx={{ height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <TextField
        placeholder={t('tableActions.search-file') + '...'}
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        disabled={busy}
        fullWidth
      />
      <Divider sx={{ mt: 1 }} />
      <Typography variant="h5" sx={{ mt: 1 }}>
        {t('countFiles', { cnt: filteredFiles.length })}
      </Typography>
      <List sx={{ overflowY: 'auto', flex: 1 }}>
        {filteredFiles.map((pdfFile, i) => {
          const macroResult = macroResults.find((r) => r.fileName === pdfFile.file.name);
          return (
            <ListItem
              key={pdfFile.file.name}
              secondaryAction={
                <IconButton
                  edge="end"
                  aria-label="delete"
                  disabled={busy}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!busy) removePdfFile(pdfFile.file.name);
                  }}
                >
                  <Delete />
                </IconButton>
              }
              disablePadding
            >
              <ListItemButton
                selected={pdfFile.active}
                disabled={busy}
                sx={{ textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden', paddingRight: '48px', gap: 0.75 }}
                onClick={() => handleListItemClick(pdfFile.file.name)}
              >
                {macroResult?.outcome === 'skipped' && (
                  <Tooltip title={macroResult.message}>
                    <WarningAmberRounded fontSize="small" color="warning" sx={{ flexShrink: 0 }} />
                  </Tooltip>
                )}
                {macroResult?.outcome === 'error' && (
                  <Tooltip title={macroResult.message}>
                    <ErrorOutlineOutlined fontSize="small" color="error" sx={{ flexShrink: 0 }} />
                  </Tooltip>
                )}
                <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {i + 1}. {pdfFile.file.name}
                </Box>
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>
    </Box>
  );
}

export default FilesList;
