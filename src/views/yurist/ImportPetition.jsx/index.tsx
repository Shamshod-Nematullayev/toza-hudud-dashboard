import MainCard from 'ui-component/cards/MainCard';
import FileInputDrop from './FileInputDrop';
import useStore from './useStore';
import FilesList from './FilesList';
import FindedDataTable from './FindedDataTable';

function ImportPetition() {
  const { pdfFiles, currentFile } = useStore();

  return (
    <MainCard contentSX={{ height: '75vh' }}>
      {pdfFiles.length == 0 ? (
        <FileInputDrop />
      ) : (
        <div style={{ display: 'flex', height: '100%' }}>
          <FilesList />
          <iframe title="PDF Preview" style={{ margin: 'auto 25px' }} src={currentFile?.url} width="50%" height="100%"></iframe>
          <FindedDataTable />
        </div>
      )}
    </MainCard>
  );
}

export default ImportPetition;
