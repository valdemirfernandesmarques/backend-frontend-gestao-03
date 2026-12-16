<template>
  <AdminEscolaLayout>
    <div class="escola-page">
      <h1>Cadastro da Escola</h1>

      <fieldset v-if="escolaId">
        <legend>Logotipo da Escola</legend>
        <div class="logo-upload-box">
          <div v-if="logoPreview" class="logo-preview">
            <img :src="logoPreview" alt="Logotipo da Escola" />
          </div>
          <div class="logo-controls">
            <input type="file" accept="image/png, image/jpeg, image/jpg" @change="onFileSelected" />
            <button type="button" :disabled="!selectedFile || uploadingLogo" @click="uploadLogo">
              {{ uploadingLogo ? 'Enviando...' : 'Salvar Logotipo' }}
            </button>
          </div>
        </div>
      </fieldset>

      <form @submit.prevent="submitForm">
        <fieldset>
          <legend>Informações da Escola</legend>
          <div class="form-group">
            <label>Nome da Escola:</label>
            <input v-model="form.nome" placeholder="Nome da escola" required />
          </div>
          <div class="form-group">
            <label>CNPJ:</label>
            <input v-model="form.cnpj" placeholder="00.000.000/0000-00" />
          </div>
          <div class="form-group">
            <label>Telefone:</label>
            <input v-model="form.telefone" placeholder="(00) 00000-0000" />
            <label>Email:</label>
            <input type="email" v-model="form.email" placeholder="email@escola.com" />
          </div>
        </fieldset>

        <fieldset>
          <legend>Endereço</legend>
          <div class="form-group">
            <label>CEP:</label>
            <input v-model="form.cep" placeholder="00000-000" @blur="buscarEndereco" />
            <label>Rua:</label>
            <input v-model="form.rua" />
          </div>
          <div class="form-group">
            <label>Número:</label>
            <input v-model="form.numero" />
            <label>Bairro:</label>
            <input v-model="form.bairro" />
          </div>
          <div class="form-group">
            <label>Cidade:</label>
            <input v-model="form.cidade" />
            <label>Estado:</label>
            <select v-model="form.estado">
              <option value="">Selecione</option>
              <option value="SP">São Paulo</option>
              <option value="RJ">Rio de Janeiro</option>
              <option value="MG">Minas Gerais</option>
            </select>
          </div>
        </fieldset>

        <div class="form-buttons">
          <button type="reset" @click="resetForm">Cancelar</button>
          <button type="submit">Salvar Escola</button>
        </div>
      </form>
    </div>
  </AdminEscolaLayout>
</template>

<script>
import AdminEscolaLayout from '../layouts/AdminEscolaLayout.vue'
import { ref, onMounted } from 'vue'
import axios from 'axios'

export default {
  name: 'Escola',
  components: { AdminEscolaLayout },
  setup() {
    const API_BASE = 'https://backend-frontend-gestao-03.onrender.com'

    const form = ref({
      nome: '',
      cnpj: '',
      telefone: '',
      email: '',
      cep: '',
      rua: '',
      numero: '',
      bairro: '',
      cidade: '',
      estado: ''
    })

    const escolaId = ref(null)
    const logoPreview = ref('')
    const selectedFile = ref(null)
    const uploadingLogo = ref(false)

    const token = localStorage.getItem('token')
    const config = { headers: { Authorization: `Bearer ${token}` } }

    const formatLogoUrl = (url) => {
      if (!url) return ''
      if (url.startsWith('data:image') || url.startsWith('http://') || url.startsWith('https://')) {
        return url
      }
      return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`
    }

    const carregarEscola = async () => {
      try {
        const res = await axios.get(`${API_BASE}/api/escolas`, config)
        if (Array.isArray(res.data) && res.data.length > 0) {
          const escola = res.data[0]
          escolaId.value = escola.id
          form.value.nome = escola.nome || ''
          logoPreview.value = formatLogoUrl(escola.logoUrl)
        }
      } catch (err) {
        console.error('Erro ao carregar dados da escola:', err)
      }
    }

    onMounted(() => {
      carregarEscola()
    })

    const onFileSelected = (event) => {
      const file = event.target.files[0]
      if (!file) return
      selectedFile.value = file
      logoPreview.value = URL.createObjectURL(file)
    }

    const uploadLogo = async () => {
      if (!selectedFile.value || !escolaId.value) return
      uploadingLogo.value = true
      try {
        const formData = new FormData()
        formData.append('logo', selectedFile.value)

        const res = await axios.put(
          `${API_BASE}/api/escolas/${escolaId.value}/logo`,
          formData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'multipart/form-data'
            }
          }
        )

        logoPreview.value = formatLogoUrl(res.data.logoUrl)
        selectedFile.value = null
        alert('Logotipo atualizado com sucesso!')
      } catch (err) {
        console.error('Erro ao enviar logotipo:', err)
        alert('Erro ao atualizar logotipo.')
      } finally {
        uploadingLogo.value = false
      }
    }

    const submitForm = async () => {
      try {
        await axios.post(`${API_BASE}/escolas`, form.value, config)
        alert('Escola cadastrada com sucesso!')
      } catch (err) {
        console.error('Erro ao salvar escola:', err)
      }
    }

    const resetForm = () => {
      form.value = {
        nome: '',
        cnpj: '',
        telefone: '',
        email: '',
        cep: '',
        rua: '',
        numero: '',
        bairro: '',
        cidade: '',
        estado: ''
      }
    }

    const buscarEndereco = async () => {
      if (!form.value.cep) return
      const cep = form.value.cep.replace(/\D/g, '')
      if (cep.length !== 8) return
      try {
        const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
        const data = await res.json()
        if (!data.erro) {
          form.value.rua = data.logradouro || ''
          form.value.bairro = data.bairro || ''
          form.value.cidade = data.localidade || ''
          form.value.estado = data.uf || ''
        }
      } catch (err) {
        console.error('Erro ao buscar CEP:', err)
      }
    }

    return {
      form,
      escolaId,
      logoPreview,
      selectedFile,
      uploadingLogo,
      onFileSelected,
      uploadLogo,
      submitForm,
      resetForm,
      buscarEndereco
    }
  }
}
</script>

<style scoped>
.escola-page {
  padding: 20px;
}

button {
  margin-bottom: 20px;
  padding: 8px 16px;
  background-color: #ff69b4;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
}

button:hover {
  opacity: 0.9;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

fieldset {
  border: 1px solid #444;
  padding: 20px;
  margin-bottom: 20px;
  border-radius: 8px;
}

legend {
  color: #ff69b4;
  font-weight: bold;
}

.logo-upload-box {
  display: flex;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}

.logo-preview img {
  max-width: 120px;
  max-height: 120px;
  object-fit: contain;
  border-radius: 8px;
  border: 1px solid #444;
  background: #1e1e2f;
  padding: 6px;
}

.logo-controls {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.form-group {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  margin-bottom: 15px;
}

.form-group label {
  flex: 1 1 150px;
  min-width: 150px;
  color: #f0f0f0;
}

.form-group input,
.form-group select {
  flex: 2 1 300px;
  padding: 8px;
  border: 1px solid #333;
  background-color: #2a2a40;
  color: #fff;
  border-radius: 5px;
}

.form-buttons {
  display: flex;
  justify-content: flex-end;
  gap: 15px;
  margin-top: 20px;
}
</style>