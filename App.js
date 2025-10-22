import React, { useState } from 'react';
import { ethers } from 'ethers';
import './App.css';

// GANTI DENGAN ALAMAT CONTRACT ANDA
const contractAddress = "0xD7ACd2a9FD159E69Bb102A1ca21C9a3e3A5F771B";
// GANTI DENGAN ABI DARI REMIX
const contractABI = [
	{
		"inputs": [
			{
				"internalType": "string",
				"name": "_hashKarya",
				"type": "string"
			},
			{
				"internalType": "string",
				"name": "_judul",
				"type": "string"
			}
		],
		"name": "daftarkanKarya",
		"outputs": [],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"anonymous": false,
		"inputs": [
			{
				"indexed": true,
				"internalType": "address",
				"name": "pemilik",
				"type": "address"
			},
			{
				"indexed": false,
				"internalType": "string",
				"name": "hashKarya",
				"type": "string"
			},
			{
				"indexed": false,
				"internalType": "string",
				"name": "judul",
				"type": "string"
			},
			{
				"indexed": false,
				"internalType": "uint256",
				"name": "timestamp",
				"type": "uint256"
			}
		],
		"name": "KaryaDidaftarkan",
		"type": "event"
	},
	{
		"inputs": [
			{
				"internalType": "string",
				"name": "",
				"type": "string"
			}
		],
		"name": "karyaTerdaftar",
		"outputs": [
			{
				"internalType": "address",
				"name": "pemilik",
				"type": "address"
			},
			{
				"internalType": "uint256",
				"name": "timestamp",
				"type": "uint256"
			},
			{
				"internalType": "string",
				"name": "hashKarya",
				"type": "string"
			},
			{
				"internalType": "string",
				"name": "judul",
				"type": "string"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "totalKarya",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "string",
				"name": "_hashKarya",
				"type": "string"
			}
		],
		"name": "verifikasiKarya",
		"outputs": [
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			},
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			},
			{
				"internalType": "string",
				"name": "",
				"type": "string"
			}
		],
		"stateMutability": "view",
		"type": "function"
	}
];

// FUNGSI UNTUK SWITCH KE JARINGAN SEPOLIA - TARUH DI SINI
const switchToSepolia = async () => {
  if (window.ethereum) {
    try {
      // Coba alihkan ke Sepolia
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0xaa36a7' }], // chainId untuk Sepolia dalam heksadesimal (11155111 dalam desimal)
      });
      return true;
    } catch (error) {
      // Jika jaringan belum ditambahkan, tambahkan
      if (error.code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: '0xaa36a7',
                chainName: 'Sepolia Testnet',
                rpcUrls: ['https://rpc.sepolia.org/'],
                blockExplorerUrls: ['https://sepolia.etherscan.io'],
                nativeCurrency: {
                  name: 'Sepolia ETH',
                  symbol: 'ETH',
                  decimals: 18,
                },
              },
            ],
          });
          return true;
        } catch (addError) {
          console.error('Gagal menambahkan jaringan Sepolia', addError);
          return false;
        }
      }
      console.error('Gagal beralih ke jaringan Sepolia', error);
      return false;
    }
  }
  return false;
};

function App() {
  const [currentAccount, setCurrentAccount] = useState('');
  const [judulInput, setJudulInput] = useState('');
  const [status, setStatus] = useState('');
  const [file, setFile] = useState(null);
  const [fileHash, setFileHash] = useState('');

  // MODIFIKASI FUNGSI connectWallet
  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        // PASTIKAN BERALIH KE SEPOLIA DULU
        const switched = await switchToSepolia();
        if (!switched) {
          setStatus('Gagal beralih ke jaringan Sepolia');
          return;
        }

        const accounts = await window.ethereum.request({ 
          method: 'eth_requestAccounts' 
        });
        setCurrentAccount(accounts[0]);
        setStatus('Wallet connected ke Sepolia!');
      } catch (error) {
        setStatus('Error connecting wallet: ' + error.message);
      }
    } else {
      setStatus('Please install MetaMask!');
    }
  };

  // Fungsi untuk menghitung hash dari file
  const calculateHash = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const arrayBuffer = reader.result;
        crypto.subtle.digest('SHA-256', arrayBuffer).then(hashBuffer => {
          const hashArray = Array.from(new Uint8Array(hashBuffer));
          const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
          resolve(hashHex);
        }).catch(reject);
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  };

  const handleFileChange = async (event) => {
    const selectedFile = event.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setStatus('Menghitung hash...');
      try {
        const hash = await calculateHash(selectedFile);
        setFileHash(hash);
        setStatus('Hash berhasil dihitung. Silakan isi judul dan daftarkan.');
      } catch (error) {
        setStatus('Error menghitung hash');
      }
    }
  };

  // MODIFIKASI FUNGSI daftarkanKarya
  const daftarkanKarya = async () => {
    if (!currentAccount) {
      setStatus('Please connect wallet first');
      return;
    }
    if (!judulInput || !fileHash) {
      setStatus('Harap isi judul dan unggah file');
      return;
    }

    // PASTIKAN MASIH DI JARINGAN SEPOLIA SEBELUM TRANSAKSI
    const switched = await switchToSepolia();
    if (!switched) {
      setStatus('Gagal beralih ke jaringan Sepolia. Silakan coba lagi.');
      return;
    }

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(contractAddress, contractABI, signer);
      
      const tx = await contract.daftarkanKarya(fileHash, judulInput);
      setStatus('Mendaftarkan karya...');
      await tx.wait();
      setStatus('Karya berhasil didaftarkan!');
      
      // Reset form
      setJudulInput('');
      setFile(null);
      setFileHash('');
      document.getElementById('fileInput').value = '';
    } catch (error) {
      setStatus('Error: ' + error.message);
    }
  };

  return (
    <div className="App" style={{ padding: '20px', fontFamily: 'Arial' }}>
      <h1>🌿 CERTIFIKREASI</h1>
      <p>Platform Sertifikasi Hak Cipta Digital</p>
      
      <button 
        onClick={connectWallet}
        style={{ padding: '10px 20px', margin: '10px' }}
      >
        {currentAccount ? `Connected: ${currentAccount.slice(0,6)}...` : 'Connect Wallet'}
      </button>
      
      <div style={{ margin: '20px 0' }}>
        <h3>Daftarkan Karya Baru</h3>
        <input 
          type="file"
          id="fileInput"
          onChange={handleFileChange}
          style={{ display: 'block', margin: '10px', padding: '8px', width: '300px' }}
        />
        <input 
          placeholder="Judul Karya" 
          value={judulInput}
          onChange={(e) => setJudulInput(e.target.value)}
          style={{ display: 'block', margin: '10px', padding: '8px', width: '300px' }}
        />
        <button 
          onClick={daftarkanKarya}
          style={{ padding: '10px 20px', margin: '10px' }}
        >
          Daftarkan Karya
        </button>
      </div>
      
      {fileHash && (
        <div style={{ margin: '10px', padding: '10px', backgroundColor: '#e0e0e0' }}>
          <strong>Hash Karya:</strong> {fileHash}
        </div>
      )}
      
      <div style={{ margin: '20px 0', padding: '10px', backgroundColor: '#f5f5f5' }}>
        <strong>Status:</strong> {status}
      </div>
    </div>
  );
}

export default App;
