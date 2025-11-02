FROM tomsik68/xampp:latest

# Copiar arquivos do projeto
COPY . /opt/lampp/htdocs/almoxarifado_papelaria/

# Definir permissões
RUN chmod -R 755 /opt/lampp/htdocs/almoxarifado_papelaria/

# Expor portas
EXPOSE 80 3306

# Comando de inicialização
CMD ["/opt/lampp/xampp", "startapache"]