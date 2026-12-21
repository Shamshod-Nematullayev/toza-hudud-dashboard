import { FormControl, InputLabel, MenuItem, Select, SelectChangeEvent } from '@mui/material';
import type { GridFilterItem } from '@mui/x-data-grid';

interface SelectInputComponentProps {
  item: GridFilterItem;
  applyValue: (value: GridFilterItem) => void;
  valueOptions: string[];
}

function SelectInputComponent(props: SelectInputComponentProps) {
  const { item, applyValue, valueOptions } = props;

  const handleChange = (event: SelectChangeEvent<string>) => {
    applyValue({ ...item, value: event.target.value });
  };

  return (
    <FormControl variant="standard">
      <InputLabel id="standard-label">Status</InputLabel>
      <Select value={(item.value as string) || 'Hammasi'} onChange={handleChange} labelId="standard-label">
        <MenuItem value="Hammasi">Hammasi</MenuItem>
        {valueOptions.map((option) => (
          <MenuItem key={option} value={option}>
            {option}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
export default SelectInputComponent;
