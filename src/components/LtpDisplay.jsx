import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useMarketData } from '../hooks/useMarketData';

const LtpDisplay = React.memo(({ ceSecid, peSecid, initialCeLtp, initialPeLtp, selectedType }) => {
  const { data: ceData } = useMarketData(ceSecid);
  const { data: peData } = useMarketData(peSecid);


  console.log("ltp.jsx");
  
  const ceLtp = ceData?.ltp ?? initialCeLtp;
  const peLtp = peData?.ltp ?? initialPeLtp;

  return (
    <>
      <Text style={[styles.info, selectedType === 'CE' && styles.activeInfo]}>CE LTP: {ceLtp?.toFixed(2) ?? 'N/A'}</Text>
      <Text style={[styles.info, selectedType === 'PE' && styles.activeInfo]}>PE LTP: {peLtp?.toFixed(2) ?? 'N/A'}</Text>
    </>
  );
});

export default LtpDisplay;

const styles = StyleSheet.create({
  info: {
    fontSize: 16,
    marginBottom: 5,
    color: '#666',
  },
  activeInfo: {
    color: '#000',
    fontWeight: 'bold',
  },
});
