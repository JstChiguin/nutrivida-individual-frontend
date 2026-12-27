import { Component } from 'react';

export default class LimiteDeErrores extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(propsAnteriores) {
    if (this.state.error && propsAnteriores.reiniciarCon !== this.props.reiniciarCon) {
      this.setState({ error: null });
    }
  }

  componentDidCatch(error) {
    console.error('NutriVida: se contuvo un error de visualización.', error);
  }

  render() {
    if (this.state.error) {
      return typeof this.props.fallback === 'function'
        ? this.props.fallback({ error: this.state.error })
        : this.props.fallback;
    }
    return this.props.children;
  }
}
