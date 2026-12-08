import React, { createContext, useContext } from 'react';

const BootstrapContext = createContext(null);

export function BootstrapProvider({ value, children }) {
  return (
    <BootstrapContext.Provider value={value}>
      {children}
    </BootstrapContext.Provider>
  );
}

export function useBootstrap() {
  return useContext(BootstrapContext);
}

export default BootstrapContext;
