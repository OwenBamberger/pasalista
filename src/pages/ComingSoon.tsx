import { Box, Typography } from '@mui/material';
import ConstructionOutlined from '@mui/icons-material/ConstructionOutlined';

export default function ComingSoon({ titulo, detalle }: { titulo: string; detalle: string }) {
  return (
    <Box sx={{ p: 4, textAlign: 'center', color: 'text.secondary' }}>
      <ConstructionOutlined sx={{ fontSize: 56, mb: 1 }} />
      <Typography variant="h5" color="text.primary" gutterBottom>
        {titulo}
      </Typography>
      <Typography>Próximamente. {detalle}</Typography>
    </Box>
  );
}
